# Teste de performance com k6 - API E-commerce Performance Lab

Trabalho de conclusão da disciplina de testes de performance. Usei o k6 para testar a API de e-commerce do professor (https://github.com/tiagotaq/ecommerce_performance_lab_api).

O teste simula um cliente novo: lista e busca produtos, se cadastra, faz login, coloca um item no carrinho, cria um pedido e consulta os pedidos.

## Como rodar

1. Baixar e subir a API do professor:

```
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start
```

A API fica em http://localhost:3000.

2. Instale o k6 e, dentro desta pasta, rode:

PowerShell:
```powershell
$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="reports/relatorio-dashboard.html"; $env:K6_WEB_DASHBOARD_PERIOD="2s"; k6 run tests/jornada-compra.test.js
```

Git Bash:
```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=reports/relatorio-dashboard.html K6_WEB_DASHBOARD_PERIOD=2s k6 run tests/jornada-compra.test.js
```

Dá para trocar a URL da API com `-e BASE_URL=http://localhost:3001`. As outras variáveis são `ADMIN_EMAIL`, `ADMIN_SENHA`, `SLO_LATENCIA_MS` e `SLO_TAXA_ERRO`.

O teste dura uns 2min40s e no final o k6 termina com erro de threshold. Isso é esperado: os thresholds são o SLO (latência p95 abaixo de 400 ms e erro abaixo de 1%) e alguns endpoints não cumprem, como mostro no resultado.

## Pastas

- `tests/jornada-compra.test.js`: o teste (cenários, setup, jornada e teardown)
- `helpers/`: configuração, dados únicos, massa de dados, métricas, think time e thresholds
- `helpers/requests/`: uma função para cada requisição (auth, produtos, carrinho, pedidos)
- `fixtures/buscas.json`: massa de dados das buscas
- `reports/`: relatório do dashboard e saída do terminal

## Onde apliquei cada conceito

| Conceito | Onde está |
|---|---|
| Rampup e rampdown | `tests/jornada-compra.test.js`, stages do `modelo_fechado` (linhas 20 a 30) e do `modelo_aberto` (linhas 32 a 48) |
| Think time | `helpers/pensar.js` (sleep de 0,5 a 1,5 s), chamado no teste depois de cada etapa (linhas 83, 89, 101, 107, 114 e 120) |
| Checks | `tests/jornada-compra.test.js`, um check de status em cada requisição (linhas 82, 88, 94, 98, 105, 110 e 117) |
| Thresholds | `helpers/slo.js` monta p(95) < 400 ms e erro < 1% para cada endpoint em cada cenário (linhas 8 a 18). São usados em `options.thresholds` (linha 50 do teste) |
| Dados únicos | `helpers/dados.js` (linhas 5 a 17): o e-mail do cliente usa o id da VU, o número da iteração e `Date.now()`. É usado no cadastro, linha 92 do teste |
| Reaproveitar dados de outra request | O token que vem do login (linha 100 do teste) é usado no carrinho e nos pedidos, no header `Authorization` (`helpers/config.js`, linhas 16 a 18). O id do produto criado no setup também é usado no carrinho (linha 104) |
| Variáveis de ambiente | `helpers/config.js`, linhas 3 a 12, todas com valor padrão |
| Massa de dados com SharedArray | `helpers/massa.js` (linhas 5 a 7) lê o `fixtures/buscas.json`. O teste sorteia um item em cada iteração (linha 77) |
| Função setup | `setup()` nas linhas 55 a 73 do teste: faz login do admin e cria um produto com estoque grande, para o pedido não falhar por falta de estoque. O `teardown()` (linhas 124 a 126) apaga esse produto |
| Métricas customizadas | `helpers/metricas.js`: Trend (`duracao_*`), Counter (`pedidos_criados`), Rate (`falha_criar_pedido` e `falha_listar_pedidos`) e Gauge (`tamanho_ultima_busca_bytes`). São alimentadas no teste nas linhas 81, 86 e 87, 111 a 113 e 118 e 119 |
| Modelo fechado | cenário `modelo_fechado` com executor `ramping-vus` (linhas 20 a 30 do teste) |
| Modelo aberto | cenário `modelo_aberto` com executor `ramping-arrival-rate` (linhas 32 a 48 do teste). Começa aos 50 s, depois que o fechado termina |
| Modularização | as requisições ficam em `helpers/requests/` (por exemplo `criarPedido` em `pedidos.js`) e o teste só chama as funções |

## Resultado

O relatório do dashboard e a saída do terminal da minha execução estão em `reports/`.

No modelo fechado (5 VUs, uns 7 requests por segundo) todos os endpoints ficaram dentro do SLO, com p(95) entre 65 e 70 ms e 0% de erro.

No modelo aberto (até 10 jornadas por segundo, uns 70 requests por segundo) quatro endpoints passaram do limite:

| Endpoint | p(95) | Erro | O que violou |
|---|---|---|---|
| `GET /search/products` | 2,02 s | 0% | latência |
| `GET /products` | 833 ms | 0% | latência |
| `POST /orders` | 77 ms | 90,2% (HTTP 503) | erro |
| `GET /orders` | 91 ms | 18,3% (HTTP 503) | erro |

No modelo fechado nada falhou porque cada usuário espera a resposta antes de fazer a próxima ação, então a quantidade de requests por segundo fica baixa. No aberto as jornadas chegam num ritmo fixo, mesmo com a API lenta, e a quantidade de requests passa dos limites em que a API foi feita para ficar lenta ou devolver 503. Conferi isso lendo o arquivo `src/utils/performance.js` da API.

O `POST /orders` e o `GET /orders` mostram latência boa porque o 503 volta rápido (uns 50 ms). O problema deles aparece na taxa de erro.
