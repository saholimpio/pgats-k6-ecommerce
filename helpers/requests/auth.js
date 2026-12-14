import http from 'k6/http';
import { BASE_URL, CABECALHO_JSON } from '../config.js';

export function registrar(usuario) {
  return http.post(`${BASE_URL}/auth/register`, JSON.stringify(usuario), {
    headers: CABECALHO_JSON,
    tags: { endpoint: 'registrar' },
  });
}

export function login(email, senha) {
  return http.post(`${BASE_URL}/auth/login`, JSON.stringify({ email, password: senha }), {
    headers: CABECALHO_JSON,
    tags: { endpoint: 'login' },
  });
}
