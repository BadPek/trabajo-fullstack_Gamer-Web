import { apiRequest } from './apiClient';

export const crearPedido = (datos, idempotencyKey) => apiRequest('/api/v1/orders', {
  method: 'POST',
  headers: {
    'Idempotency-Key': idempotencyKey,
  },
  body: JSON.stringify(datos),
});

export const misPedidos = (size = 20) => apiRequest(
  `/api/v1/orders/me?size=${encodeURIComponent(size)}`,
  { method: 'GET' }
);
