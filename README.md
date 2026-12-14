# Desafio de Testes de Performance com k6 — API E-commerce Performance Lab

Projeto de teste de performance com **k6** para a API de e-commerce da disciplina
([tiagotaq/ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api)).
O teste simula a jornada de um cliente novo: navega nos produtos, busca, se cadastra,
faz login, coloca um item no carrinho, cria um pedido e consulta seus pedidos.

## Como rodar

1. Em outra pasta, baixe e suba a API do professor (Node.js 18+):
   ```
   git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
   cd ecommerce_performance_lab_api
   npm install
   npm start
   ```
   Ela sobe em `http://localhost:3000` e não precisa de banco de dados.
2. Instale o k6 ([documentação](https://grafana.com/docs/k6/latest/set-up/install-k6/)).
3. Na raiz deste projeto:

PowerShell:
```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/relatorio-dashboard.html"; $env:K6_WEB_DASHBOARD_PERIOD="2s"; k6 run tests/jornada-compra.test.js
```

Git Bash / Linux / macOS:
```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/relatorio-dashboard.html K6_WEB_DASHBOARD_PERIOD=2s k6 run tests/jornada-compra.test.js
```

Variáveis de ambiente opcionais (`-e NOME=valor`): `BASE_URL` (padrão `http://localhost:3000`),
`ADMIN_EMAIL`, `ADMIN_SENHA`, `SLO_LATENCIA_MS` (padrão 400) e `SLO_TAXA_ERRO` (padrão 0.01).
Exemplo: `k6 run -e BASE_URL=http://localhost:3001 tests/jornada-compra.test.js`.

> A execução leva cerca de 2 min 40 s. Ela termina com código 99 e vários thresholds
> em vermelho **de propósito**: eles são o SLO (latência p95 < 400 ms e erro < 1%) e mostram
> quais endpoints da API o violam (veja "Resultado").

## Estrutura

```
tests/jornada-compra.test.js   script principal: cenários, setup, jornada, teardown
helpers/config.js              variáveis de ambiente, SLO e cabeçalhos
helpers/dados.js               geração de dados únicos
helpers/massa.js               leitura da massa de dados (SharedArray)
helpers/metricas.js            métricas customizadas
helpers/pensar.js              think time
helpers/slo.js                 montagem dos thresholds por endpoint e por cenário
helpers/requests/*.js          uma função por requisição (auth, produtos, carrinho, pedidos)
fixtures/buscas.json           massa de dados de busca (termo + categoria)
reports/                       relatório do Web Dashboard, saída do terminal e resumo JSON
```

## Onde cada conceito foi aplicado

| Conceito | Onde |
|---|---|
| Rampup e rampdown (stages) | `tests/jornada-compra.test.js`: `stages` do `modelo_fechado` (linhas 20-30, 10 s subindo para 5 VUs, 20 s no patamar, 10 s descendo a 0) e do `modelo_aberto` (linhas 32-48, rampup de 1 para 3 it/s e rampdown final para 0) |
| Think time (sleep) | `helpers/pensar.js` (`sleep` com tempo aleatório entre 0,5 s e 1,5 s), chamado depois de cada etapa da jornada em `tests/jornada-compra.test.js` (linhas 83, 89, 101, 107, 114, 120) |
| Checks | `tests/jornada-compra.test.js`, um `check` de status por requisição (linhas 82, 88, 94, 98, 105, 110, 117); o threshold global `checks` está em `helpers/slo.js` (linha 9) |
| Thresholds | `helpers/slo.js`: p(95) < 400 ms e taxa de erro < 1% para cada um dos 4 endpoints em cada cenário (linhas 8-18); aplicados em `options.thresholds` (`tests/jornada-compra.test.js`, linha 50) |
| Geração dinâmica de dados únicos | `helpers/dados.js`: e-mail e nome do cliente usam `exec.vu.idInTest` + `exec.vu.iterationInInstance` + `Date.now()` (linhas 5-17); usado no cadastro (`tests/jornada-compra.test.js`, linha 92) |
| Reaproveitamento de dados de outra request | o token devolvido pelo `POST /auth/login` (`tests/jornada-compra.test.js`, linha 100) é enviado no cabeçalho `Authorization` do carrinho e dos pedidos (`helpers/config.js`, `cabecalhoAutenticado`, linhas 16-18); o `id` do produto criado no `setup` é reaproveitado no carrinho (linha 104) |
| Variáveis de ambiente | `helpers/config.js` (linhas 3-12): `__ENV.BASE_URL`, `ADMIN_EMAIL`, `ADMIN_SENHA`, `SLO_*`, todas com valor padrão |
| Massa de dados externa com SharedArray | `helpers/massa.js` (linhas 5-7) lê `fixtures/buscas.json`; cada jornada sorteia um registro com `buscaAleatoria()` (`tests/jornada-compra.test.js`, linha 77) |
| Função setup | `tests/jornada-compra.test.js`, `setup()` (linhas 55-73): faz login do admin e cria um produto com estoque de 1.000.000, para os pedidos não falharem por estoque; o `teardown()` (linhas 124-126) remove esse produto |
| Métricas customizadas | `helpers/metricas.js`: Trend (`duracao_*`), Counter (`pedidos_criados`), Rate (`falha_criar_pedido`, `falha_listar_pedidos`) e Gauge (`tamanho_ultima_busca_bytes`); alimentadas em `tests/jornada-compra.test.js` (linhas 81, 86-87, 111-113, 118-119) |
| Modelo fechado (usuários virtuais) | cenário `modelo_fechado`, executor `ramping-vus` (`tests/jornada-compra.test.js`, linhas 20-30) |
| Modelo aberto (throughput) | cenário `modelo_aberto`, executor `ramping-arrival-rate`, com `preAllocatedVUs` e `maxVUs` (`tests/jornada-compra.test.js`, linhas 32-48); começa em `startTime: '50s'`, depois do fechado |
| Modularização | `helpers/` e `helpers/requests/`: cada requisição é uma função própria (por exemplo `criarPedido` em `helpers/requests/pedidos.js`), e o script principal só orquestra a jornada |

## Resultado da execução (evidências em `reports/`)

Execução local, API do professor em `localhost:3000` (arquivos: `reports/relatorio-dashboard.html`,
`reports/saida-terminal.txt`, `reports/resumo.json`).

**Modelo fechado (5 VUs, ~7 req/s no total): tudo dentro do SLO.** Todos os endpoints com
p(95) por volta de 52 ms e 0% de erro.

**Modelo aberto (até 10 jornadas/s, cerca de 70 req/s): quatro endpoints violam o SLO.**

| Endpoint | p(95) | Erro | SLO |
|---|---|---|---|
| `GET /search/products` | 2,01 s | 0% | viola (latência) |
| `GET /products` | 819 ms | 0% | viola (latência) |
| `POST /orders` | 70 ms | 88,3% (HTTP 503) | viola (erro) |
| `GET /orders` | 78 ms | 15,5% (HTTP 503) | viola (erro) |

Leitura: a degradação depende da **taxa de requisições** que a API recebe. No modelo fechado
a taxa fica baixa, porque cada usuário espera a resposta antes de agir, e nada falha. No modelo
aberto a chegada de jornadas não depende da resposta, e a taxa passa dos limites em que a API
passa a ficar lenta ou a responder 503. A causa foi confirmada lendo `src/utils/performance.js`
da API (perfis `gradual-latency`, `abrupt-latency`, `abrupt-errors` e `gradual-errors`).

Observações: `POST /orders` e `GET /orders` falham rápido (o 503 vem em ~50 ms), por isso a
latência deles parece boa e o problema aparece na taxa de erro. A última execução usou
`preAllocatedVUs: 100` e não teve iterações descartadas.
