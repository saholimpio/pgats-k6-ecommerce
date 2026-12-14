import { sleep } from 'k6';

// Think time: pausa aleatória entre dois valores (em segundos) para simular
// o usuário lendo a tela antes da próxima ação.
export function pensar(minimo = 0.5, maximo = 1.5) {
  sleep(minimo + Math.random() * (maximo - minimo));
}
