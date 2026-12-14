import { SLO_LATENCIA_MS, SLO_TAXA_ERRO } from './config.js';

export const ENDPOINTS = ['listar_produtos', 'buscar_produtos', 'criar_pedido', 'listar_pedidos'];
export const CENARIOS = ['modelo_fechado', 'modelo_aberto'];

// Um threshold de latência (p95) e um de erro para cada endpoint em cada cenário.
// Assim o relatório mostra quem viola o SLO e em qual modelo de carga.
export function montarThresholds() {
  const thresholds = { checks: ['rate>0.95'] };
  for (const cenario of CENARIOS) {
    for (const endpoint of ENDPOINTS) {
      const filtro = `{scenario:${cenario},endpoint:${endpoint}}`;
      thresholds[`http_req_duration${filtro}`] = [`p(95)<${SLO_LATENCIA_MS}`];
      thresholds[`http_req_failed${filtro}`] = [`rate<${SLO_TAXA_ERRO}`];
    }
  }
  return thresholds;
}
