import { getAccessToken, refrescar } from './authApi';

const DEFAULT_API_URL = 'http://localhost:8080';

const getApiUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

const parseJsonSafe = async (response) => {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const buildRequestInit = (options, token) => {
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  return {
    ...options,
    headers,
  };
};

const authorizedRequest = async (path, options = {}) => {
  const url = `${getApiUrl()}${path}`;
  let response = await fetch(url, buildRequestInit(options, getAccessToken()));

  if (response.status === 401) {
    await refrescar();
    response = await fetch(url, buildRequestInit(options, getAccessToken()));
  }

  if (!response.ok) {
    const body = await parseJsonSafe(response);
    const error = new Error(body?.detail || body?.message || `Error HTTP ${response.status}`);
    error.status = response.status;
    error.fieldErrors = body?.fieldErrors || body?.errors || [];
    throw error;
  }

  return parseJsonSafe(response);
};

export const listar = async () => {
  const data = await authorizedRequest('/api/v1/admin/products?size=100', { method: 'GET' });
  return Array.isArray(data?.content) ? data.content : [];
};

export const obtener = async (id) => authorizedRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  { method: 'GET' }
);

export const crear = async (datos) => authorizedRequest('/api/v1/admin/products', {
  method: 'POST',
  body: JSON.stringify(datos),
});

export const actualizar = async (id, datos) => authorizedRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  {
    method: 'PUT',
    body: JSON.stringify(datos),
  }
);

export const archivar = async (id) => authorizedRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}`,
  { method: 'DELETE' }
);

export const reactivar = async (id) => authorizedRequest(
  `/api/v1/admin/products/${encodeURIComponent(id)}/status`,
  {
    method: 'PATCH',
    body: JSON.stringify({ status: 'ACTIVE' }),
  }
);

export const subirFoto = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const data = await authorizedRequest('/api/v1/admin/products/media', {
    method: 'POST',
    body: formData,
  });

  return data?.ruta ?? '';
};
