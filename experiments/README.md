# Experimentos computacionais reproduzíveis

Esta pasta define o protocolo de registro para simulações didáticas da GENIALIDADE.

## Registro mínimo de cada execução

Cada experimento deve guardar:
- identificador e pergunta de pesquisa;
- hipótese e equações/modelo usados;
- versão/commit do código;
- parâmetros completos e unidades;
- ambiente (versão do Python e dependências);
- semente aleatória, quando houver;
- comando de execução;
- resultados brutos, resumo e limitações;
- data da execução e responsável pela revisão.

## Execução atual

Na raiz do repositório:

```bash
python -m unittest discover -s tests -v
```

Os modelos atualmente incluídos são determinísticos e não exigem semente aleatória. Não inventar medições nem substituir resultados ausentes por valores ilustrativos. Toda simulação deve ser rotulada como computacional, nunca como experimento físico.

## Critérios de qualidade

1. Repetir a execução com os mesmos parâmetros.
2. Comparar casos simples com soluções analíticas.
3. Registrar erros numéricos e limites de escala.
4. Revisar unidades e hipóteses.
5. Preservar dados e código usados na análise.

Finalidade exclusivamente civil, pacífica e educativa.
