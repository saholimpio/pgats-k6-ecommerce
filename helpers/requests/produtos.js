import http from 'k6/http';
import { BASE_URL, cabecalhoAutenticado } from '../config.js';

export function listarProdutos(categoria) {
  return http.get(`${BASE_URL}/products?category=${encodeURIComponent(categoria)}&limit=10`, {
    tags: { endpoint: 'listar_produtos' },
  });
}

export function buscarProdutos(termo, categoria) {
  const url = `${BASE_URL}/search/products?q=${encodeURIComponent(termo)}&category=${encodeURIComponent(categoria)}&limit=10`;
  return http.get(url, { tags: { endpoint: 'buscar_produtos' } });
}

export function criarProduto(token, produto) {
  return http.post(`${BASE_URL}/products`, JSON.stringify(produto), {
    headers: cabecalhoAutenticado(token),
    tags: { endpoint: 'criar_produto' },
  });
}

export function removerProduto(token, id) {
  return http.del(`${BASE_URL}/products/${id}`, null, {
    headers: cabecalhoAutenticado(token),
    tags: { endpoint: 'remover_produto' },
  });
}
