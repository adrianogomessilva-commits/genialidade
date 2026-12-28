export const SOURCE = {
 id:"world-bank-wdi", name:"World Development Indicators (WDI)", publisher:"World Bank",
 apiBase:"https://api.worldbank.org/v2",
 datasetUrl:"https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators",
 apiDocumentation:"https://datahelpdesk.worldbank.org/knowledgebase/articles/889392",
 licenseName:"Creative Commons Attribution 4.0 International (CC BY 4.0)",
 licenseUrl:"https://creativecommons.org/licenses/by/4.0/",
 licenseStatus:"verified_permits_use",
 termsNote:"O catálogo WDI informa CC BY 4.0. A atribuição do provedor de cada indicador é preservada; verificar condições específicas antes de ampliar o uso."
};
export const INDICATORS=[
 {code:"NY.GDP.MKTP.KD.ZG",name:"Crescimento do PIB (anual, %)",unit:"%",frequency:"annual",provider:"Estatísticas nacionais, OECD e estimativas do Banco Mundial, conforme a série.",pageUrl:"https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG",interpretation:"Variação anual do PIB real; não é medida intradiária nem previsão."},
 {code:"FP.CPI.TOTL.ZG",name:"Inflação ao consumidor (anual, %)",unit:"%",frequency:"annual",provider:"International Financial Statistics (IMF), conforme a página do indicador.",pageUrl:"https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG",interpretation:"Variação anual dos preços ao consumidor; preservar diferenças nacionais e revisões."},
 {code:"SL.UEM.TOTL.ZS",name:"Desemprego total (estimativa modelada ILO, % da força de trabalho)",unit:"%",frequency:"annual",provider:"ILO Modelled Estimates database (ILOEST), conforme a página do indicador.",pageUrl:"https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS",interpretation:"Estimativa modelada; não equivale a contagem administrativa de desempregados."}
];
export const REGIONS=[
 {id:"asia",name:"Ásia — amostra de economias",coverageNote:"Amostra selecionada para o piloto; não representa todos os países da Ásia.",countries:[{code:"CHN",name:"China"},{code:"IND",name:"Índia"},{code:"IDN",name:"Indonésia"},{code:"JPN",name:"Japão"},{code:"KOR",name:"Coreia do Sul"},{code:"SGP",name:"Singapura"}]},
 {id:"europe",name:"Europa — amostra de economias",coverageNote:"Amostra selecionada para o piloto; não representa todos os países da Europa.",countries:[{code:"DEU",name:"Alemanha"},{code:"FRA",name:"França"},{code:"GBR",name:"Reino Unido"},{code:"ITA",name:"Itália"},{code:"ESP",name:"Espanha"},{code:"NLD",name:"Países Baixos"}]},
 {id:"usa",name:"Estados Unidos",coverageNote:"Cobertura piloto: Estados Unidos.",countries:[{code:"USA",name:"Estados Unidos"}]},
 {id:"brazil",name:"Brasil",coverageNote:"Cobertura piloto: Brasil.",countries:[{code:"BRA",name:"Brasil"}]}
];
export const CRON_JOBS={"0 6 * * *":"asia","0 10 * * *":"europe","0 14 * * *":"usa","0 18 * * *":"brazil","0 22 * * *":"consolidate"};
export const REGION_BY_ID=Object.fromEntries(REGIONS.map(x=>[x.id,x]));
export const INDICATOR_BY_CODE=Object.fromEntries(INDICATORS.map(x=>[x.code,x]));
