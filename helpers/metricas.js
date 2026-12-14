import { Trend, Counter, Rate, Gauge } from 'k6/metrics';

// Métricas customizadas, uma por tipo ensinado: Trend, Counter, Rate e Gauge.
export const duracaoListarProdutos = new Trend('duracao_listar_produtos', true);
export const duracaoBuscarProdutos = new Trend('duracao_buscar_produtos', true);
export const duracaoCriarPedido = new Trend('duracao_criar_pedido', true);
export const duracaoListarPedidos = new Trend('duracao_listar_pedidos', true);

export const pedidosCriados = new Counter('pedidos_criados');

export const falhaCriarPedido = new Rate('falha_criar_pedido');
export const falhaListarPedidos = new Rate('falha_listar_pedidos');

export const tamanhoUltimaBusca = new Gauge('tamanho_ultima_busca_bytes');
