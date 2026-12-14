import http from 'k6/http';
import { BASE_URL, cabecalhoAutenticado } from '../config.js';

export function criarPedido(token) {
  return http.post(`${BASE_URL}/orders`, null, {
    headers: cabecalhoAutenticado(token),
    tags: { endpoint: 'criar_pedido' },
  });
}

export function listarPedidos(token) {
  return http.get(`${BASE_URL}/orders`, {
    headers: cabecalhoAutenticado(token),
    tags: { endpoint: 'listar_pedidos' },
  });
}
