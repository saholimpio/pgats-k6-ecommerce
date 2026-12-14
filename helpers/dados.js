import exec from 'k6/execution';

// Sufixo que não se repete: VU + iteração daquela VU + instante em milissegundos.
// Duas VUs nunca geram o mesmo id e a mesma VU nunca repete a iteração.
export function sufixoUnico() {
  return `${exec.vu.idInTest}-${exec.vu.iterationInInstance}-${Date.now()}`;
}

// Usuário novo a cada iteração: a API recusa e-mail repetido (409).
export function gerarUsuarioUnico() {
  const sufixo = sufixoUnico();
  return {
    name: `Cliente K6 ${sufixo}`,
    email: `k6.${sufixo}@teste.local`,
    password: 'senha123',
  };
}
