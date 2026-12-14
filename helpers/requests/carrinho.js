import http from 'k6/http';
import { BASE_URL, cabecalhoAutenticado } from '../config.js';

export function adicionarAoCarrinho(token, productId, quantity) {
  return http.post(`${BASE_URL}/cart/items`, JSON.stringify({ productId, quantity }), {
    headers: cabecalhoAutenticado(token),
    tags: { endpoint: 'adicionar_carrinho' },
  });
}
