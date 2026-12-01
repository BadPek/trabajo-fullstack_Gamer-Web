const DEFAULT_API_URL = 'http://localhost:8080';

const getApiBaseUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('media/')) return `${getApiBaseUrl()}/api/v1/products/${path}`;
  return path.startsWith('/') ? path : `/${path}`;
};