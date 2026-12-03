import { apiRequest } from './apiClient';

export const listar = async (status = '') => {
  const params = new URLSearchParams({ size: '100' });
  if (status) {
    params.set('status', status);
  }
  const data = await apiRequest(`/api/v1/admin/products?${params.toString()}`, { method: 'GET' });
  return Array.isArray(data?.content) ? data.content : [];
};

export const obtener = async (id) => apiRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  { method: 'GET' }
);

export const crear = async (datos) => apiRequest('/api/v1/admin/products', {
  method: 'POST',
  body: JSON.stringify(datos),
});

export const actualizar = async (id, datos) => apiRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  {
    method: 'PUT',
    body: JSON.stringify(datos),
  }
);

export const archivar = async (id) => apiRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  { method: 'DELETE' }
);

export const reactivar = async (id) => apiRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}/status`,
  {
    method: 'PATCH',
    body: JSON.stringify({ status: 'ACTIVE' }),
  }
);

export const subirFoto = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const data = await apiRequest('/api/v1/admin/products/media', {
    method: 'POST',
    body: formData,
  });

  return data?.ruta ?? '';
};
