import { check } from 'k6';
import { ADMIN } from '../helpers/config.js';
import { gerarUsuarioUnico } from '../helpers/dados.js';
import { buscaAleatoria } from '../helpers/massa.js';
import { pensar } from '../helpers/pensar.js';
import { montarThresholds } from '../helpers/slo.js';
import {
  duracaoListarProdutos, duracaoBuscarProdutos, duracaoCriarPedido, duracaoListarPedidos,
  pedidosCriados, falhaCriarPedido, falhaListarPedidos, tamanhoUltimaBusca,
} from '../helpers/metricas.js';
import { registrar, login } from '../helpers/requests/auth.js';
import { listarProdutos, buscarProdutos, criarProduto, removerProduto } from '../helpers/requests/produtos.js';
import { adicionarAoCarrinho } from '../helpers/requests/carrinho.js';
import { criarPedido, listarPedidos } from '../helpers/requests/pedidos.js';

export const options = {
  scenarios: {
    // MODELO FECHADO: número de usuários virtuais controlado (rampup, patamar, rampdown).
    // Cada VU só começa uma nova jornada quando termina a anterior.
    modelo_fechado: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 5 }, // rampup
        { duration: '20s', target: 5 }, // patamar
        { duration: '10s', target: 0 }, // rampdown
      ],
      gracefulRampDown: '5s',
    },
    // MODELO ABERTO: controlamos a chegada de jornadas por segundo (throughput),
    // não importa se o servidor está lento. Começa depois que o fechado termina.
    modelo_aberto: {
      executor: 'ramping-arrival-rate',
      startTime: '50s',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 100,
      maxVUs: 400,
      stages: [
        { duration: '10s', target: 3 },  // rampup
        { duration: '20s', target: 3 },  // patamar 1
        { duration: '10s', target: 6 },
        { duration: '20s', target: 6 },  // patamar 2
        { duration: '10s', target: 10 },
        { duration: '20s', target: 10 }, // patamar 3
        { duration: '10s', target: 0 },  // rampdown
      ],
    },
  },
  thresholds: montarThresholds(),
};

// Roda uma vez antes da carga: loga como admin e cria um produto só para o teste,
// com estoque enorme, para os pedidos não esbarrarem em "estoque insuficiente".
export function setup() {
  const resLogin = login(ADMIN.email, ADMIN.senha);
  if (resLogin.status !== 200) {
    throw new Error(`Setup: login do admin falhou (status ${resLogin.status}). A API está no ar?`);
  }
  const tokenAdmin = resLogin.json('token');

  const resProduto = criarProduto(tokenAdmin, {
    name: 'Produto exclusivo do teste k6',
    description: 'Criado no setup, removido no teardown',
    categoryId: 1,
    price: 99.9,
    stock: 1000000,
  });
  if (resProduto.status !== 201) {
    throw new Error(`Setup: não foi possível criar o produto (status ${resProduto.status}).`);
  }
  return { tokenAdmin, produtoId: resProduto.json('id') };
}

// Jornada de compra de um cliente novo.
export default function (dados) {
  const busca = buscaAleatoria();

  // 1) navegação anônima
  const resListagem = listarProdutos(busca.categoria);
  duracaoListarProdutos.add(resListagem.timings.duration);
  check(resListagem, { 'listar produtos: status 200': (r) => r.status === 200 });
  pensar();

  const resBusca = buscarProdutos(busca.termo, busca.categoria);
  duracaoBuscarProdutos.add(resBusca.timings.duration);
  tamanhoUltimaBusca.add(resBusca.body.length);
  check(resBusca, { 'buscar produtos: status 200': (r) => r.status === 200 });
  pensar();

  // 2) cadastro com dados únicos e login; o token do login é reaproveitado abaixo
  const usuario = gerarUsuarioUnico();
  const resCadastro = registrar(usuario);
  const cadastrou = check(resCadastro, { 'cadastro: status 201': (r) => r.status === 201 });
  if (!cadastrou) return;

  const resLogin = login(usuario.email, usuario.password);
  const logou = check(resLogin, { 'login: status 200': (r) => r.status === 200 });
  if (!logou) return;
  const token = resLogin.json('token');
  pensar();

  // 3) compra usando o token e o produto criado no setup
  const resCarrinho = adicionarAoCarrinho(token, dados.produtoId, 1);
  const noCarrinho = check(resCarrinho, { 'carrinho: status 201': (r) => r.status === 201 });
  if (!noCarrinho) return;
  pensar();

  const resPedido = criarPedido(token);
  const pedidoOk = check(resPedido, { 'criar pedido: status 201': (r) => r.status === 201 });
  duracaoCriarPedido.add(resPedido.timings.duration);
  falhaCriarPedido.add(!pedidoOk);
  if (pedidoOk) pedidosCriados.add(1);
  pensar();

  const resPedidos = listarPedidos(token);
  const listouOk = check(resPedidos, { 'listar pedidos: status 200': (r) => r.status === 200 });
  duracaoListarPedidos.add(resPedidos.timings.duration);
  falhaListarPedidos.add(!listouOk);
  pensar();
}

// Roda uma vez no final: apaga o produto criado no setup.
export function teardown(dados) {
  removerProduto(dados.tokenAdmin, dados.produtoId);
}
