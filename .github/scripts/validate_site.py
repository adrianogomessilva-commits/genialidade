#!/usr/bin/env python3
"""Valida links locais, acessibilidade essencial, cabeçalhos e sintaxe JavaScript."""
from __future__ import annotations

import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
ERRORS: list[str] = []


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()
        self.references: list[tuple[str, str]] = []
        self.inline_scripts: list[str] = []
        self._script_src = False
        self._script_parts: list[str] = []
        self._script_executable = False
        self.has_main = False
        self.has_skip_link = False
        self.has_accessibility_stylesheet = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if any(re.fullmatch(r"on[a-z]+", name.lower()) for name in values):
            ERRORS.append("Atributo JavaScript inline detectado; use listeners em arquivo .js.")
        element_id = values.get("id")
        if element_id:
            self.ids.add(element_id)
        if tag == "main" and element_id == "main-content":
            self.has_main = True
        if tag == "a" and "skip-link" in (values.get("class") or "").split():
            self.has_skip_link = values.get("href") == "#main-content"
        if tag == "link" and values.get("href") == "/acessibilidade.css":
            self.has_accessibility_stylesheet = True
        for key in ("href", "src"):
            value = values.get(key)
            if value:
                self.references.append((tag, value))
        if tag == "img" and not (values.get("alt") or "").strip():
            ERRORS.append("Imagem sem texto alternativo (alt).")
        if tag == "a" and values.get("target", "").lower() == "_blank":
            rel = set((values.get("rel") or "").lower().split())
            if "noopener" not in rel:
                ERRORS.append("Link com target=_blank sem rel=noopener.")
        if tag == "script":
            self._script_src = bool(values.get("src"))
            script_type = (values.get("type") or "").split(";", 1)[0].strip().lower()
            self._script_executable = script_type in {
                "",
                "text/javascript",
                "application/javascript",
                "text/ecmascript",
                "application/ecmascript",
                "module",
            }
            self._script_parts = []

    def handle_data(self, data: str) -> None:
        if self._script_parts is not None and not self._script_src and self._script_executable:
            self._script_parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "script":
            if self._script_parts and "".join(self._script_parts).strip():
                self.inline_scripts.append("".join(self._script_parts))
            self._script_parts = []
            self._script_src = False
            self._script_executable = False


def parse_page(path: Path) -> PageParser:
    parser = PageParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    return parser


pages = sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts)
if not pages:
    ERRORS.append("Nenhuma página HTML foi encontrada.")

parsed_pages: dict[Path, PageParser] = {}
for page in pages:
    parser = parse_page(page)
    parsed_pages[page.resolve()] = parser
    relative = page.relative_to(ROOT)
    if not parser.has_main:
        ERRORS.append(f"{relative}: falta <main id='main-content'>.")
    if not parser.has_skip_link:
        ERRORS.append(f"{relative}: falta link para pular ao conteúdo principal.")
    if not parser.has_accessibility_stylesheet:
        ERRORS.append(f"{relative}: falta a folha compartilhada de acessibilidade.")
    if parser.inline_scripts:
        ERRORS.append(f"{relative}: há JavaScript inline; use arquivo .js local para respeitar a CSP.")

for page in pages:
    parser = parsed_pages[page.resolve()]
    for tag, raw_url in parser.references:
        parts = urlsplit(raw_url.strip())
        if parts.scheme.lower() == "javascript":
            ERRORS.append(f"{page.relative_to(ROOT)}: URL javascript: não permitida: {raw_url}")
            continue
        if parts.scheme or parts.netloc or raw_url.startswith("//"):
            continue
        local_path = unquote(parts.path)
        if not local_path:
            target = page.resolve()
        elif local_path.startswith("/"):
            target = (ROOT / local_path.lstrip("/")).resolve()
        else:
            target = (page.parent / local_path).resolve()
        try:
            target.relative_to(ROOT.resolve())
        except ValueError:
            ERRORS.append(f"{page.relative_to(ROOT)}: caminho local fora do projeto: {raw_url}")
            continue
        if target.is_dir():
            target = target / "index.html"
        if not target.exists() and not target.suffix:
            html_candidate = target.with_suffix(".html")
            if html_candidate.is_file():
                target = html_candidate
        if not target.is_file():
            ERRORS.append(f"{page.relative_to(ROOT)}: recurso local ausente: {raw_url}")
            continue
        if parts.fragment and target.suffix.lower() == ".html":
            target_parser = parsed_pages.get(target.resolve())
            if target_parser is None:
                target_parser = parse_page(target)
            if unquote(parts.fragment) not in target_parser.ids:
                ERRORS.append(f"{page.relative_to(ROOT)}: âncora inexistente em {raw_url}")

# Institutional identity guard: detect accidental removal or naming drift.
identity_requirements = {
    ROOT / "index.html": [
        "GENIALIDADE GLOBAL TECHNOLOGY",
        "SYSTEM OF INTELLIGENCE, SECURITY",
        "Advanced Intelligent Security Architecture",
        "One Intelligence. Multiple Dimensions. A Unified Global Security Architecture.",
        "GENIALIDADE SISTEMA",
    ],
    ROOT / "system" / "index.html": [
        "GENIALIDADE GLOBAL TECHNOLOGY",
        "SYSTEM OF INTELLIGENCE, SECURITY",
        "Advanced Intelligent Security Architecture",
        "One Intelligence. Multiple Dimensions. A Unified Global Security Architecture.",
        "GENIALIDADE SISTEMA",
    ],
}
for identity_page, required_phrases in identity_requirements.items():
    if not identity_page.is_file():
        ERRORS.append(f"{identity_page.relative_to(ROOT)}: página institucional obrigatória ausente.")
        continue
    identity_text = identity_page.read_text(encoding="utf-8")
    for phrase in required_phrases:
        if phrase not in identity_text:
            ERRORS.append(
                f"{identity_page.relative_to(ROOT)}: elemento obrigatório da identidade institucional ausente: {phrase}"
            )
    if "GENIALIDADESYSTEM" in identity_text:
        ERRORS.append(
            f"{identity_page.relative_to(ROOT)}: nome legado GENIALIDADESYSTEM; use GENIALIDADE SISTEMA."
        )

headers_path = ROOT / "_headers"
if not headers_path.is_file():
    ERRORS.append("Arquivo _headers ausente.")
else:
    header_text = headers_path.read_text(encoding="utf-8")
    required = [
        "X-Content-Type-Options: nosniff",
        "Referrer-Policy:",
        "X-Frame-Options: DENY",
        "Cross-Origin-Opener-Policy: same-origin",
        "Cross-Origin-Resource-Policy: same-origin",
        "X-DNS-Prefetch-Control: off",
        "Strict-Transport-Security:",
        "Permissions-Policy:",
        "Content-Security-Policy:",
    ]
    for item in required:
        if item not in header_text:
            ERRORS.append(f"_headers: cabeçalho obrigatório ausente: {item}")
    csp = re.search(r"(?im)^\s*Content-Security-Policy:\s*(.+)$", header_text)
    if not csp:
        ERRORS.append("_headers: Content-Security-Policy inválida ou ausente.")
    else:
        directives = csp.group(1).split(";")
        script_policy = next((d.strip() for d in directives if d.strip().startswith("script-src ")), "")
        if "'self'" not in script_policy or "unsafe-inline" in script_policy or "unsafe-eval" in script_policy:
            ERRORS.append("_headers: script-src deve permitir apenas scripts da própria origem.")
        if "unsafe-eval" in csp.group(1):
            ERRORS.append("_headers: unsafe-eval não deve ser permitido.")
        if "script-src-attr 'none'" not in csp.group(1):
            ERRORS.append("_headers: script-src-attr deve bloquear manipuladores inline.")

js_files = sorted(p for p in ROOT.rglob("*.js") if ".git" not in p.parts)
for js_file in js_files:
    result = subprocess.run(
        ["node", "--check", str(js_file)],
        cwd=ROOT,
        text=True,
        capture_output=True,
        check=False,
    )
    if result.returncode:
        ERRORS.append(f"{js_file.relative_to(ROOT)}: sintaxe JavaScript inválida. {result.stderr.strip()}")

if ERRORS:
    print("FALHAS NA VALIDACAO DO SITE:")
    for error in ERRORS:
        print(f"- {error}")
    raise SystemExit(1)

print(f"Validação aprovada: {len(pages)} páginas HTML, {len(js_files)} arquivos JavaScript, links locais, acessibilidade básica e cabeçalhos de segurança.")
