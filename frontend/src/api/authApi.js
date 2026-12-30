import { request } from './client';

export function login(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}
