import { apiRequest } from './apiClient';

const normalizePage = (data, fallbackSize) => ({
  content: Array.isArray(data?.content) ? data.content : [],
  page: Number.isInteger(data?.page) ? data.page : 0,
  size: Number.isInteger(data?.size) ? data.size : fallbackSize,
  totalElements: Number.isFinite(data?.totalElements) ? data.totalElements : 0,
  totalPages: Number.isInteger(data?.totalPages) ? data.totalPages : 0,
});

export const listarPedidos = async ({
  page = 0,
  size = 20,
  status = '',
  from = '',
  to = '',
} = {}) => {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (status) params.set('status', status);
  if (from) params.set('from', from);
  if (to) params.set('to', to);

  const data = await apiRequest(`/api/v1/admin/orders?${params.toString()}`, {
    method: 'GET',
  });
  return normalizePage(data, size);
};

export const obtenerPedido = async (id) => apiRequest(
  `/api/v1/admin/orders/${encodeURIComponent(String(id || '').trim())}`,
  { method: 'GET' }
);
