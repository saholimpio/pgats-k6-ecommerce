// Configuração do teste. Tudo que muda de ambiente para ambiente vem de variável
// de ambiente do k6 (-e NOME=valor), com um valor padrão para rodar local.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export const ADMIN = {
  email: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  senha: __ENV.ADMIN_SENHA || '123456',
};

// SLO combinado em aula: latência até 400 ms e no máximo 1% de erro.
export const SLO_LATENCIA_MS = Number(__ENV.SLO_LATENCIA_MS) || 400;
export const SLO_TAXA_ERRO = Number(__ENV.SLO_TAXA_ERRO) || 0.01;

export const CABECALHO_JSON = { 'Content-Type': 'application/json' };

export function cabecalhoAutenticado(token) {
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
}
