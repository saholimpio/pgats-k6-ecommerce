import { SharedArray } from 'k6/data';

// Massa de dados lida de arquivo externo uma única vez e compartilhada entre
// todas as VUs (não copia o conteúdo para a memória de cada uma).
export const buscas = new SharedArray('buscas', function () {
  return JSON.parse(open('../fixtures/buscas.json'));
});

export function buscaAleatoria() {
  return buscas[Math.floor(Math.random() * buscas.length)];
}
