import { getAccessToken, refrescar } from './authApi';

const DEFAULT_API_URL = 'http://localhost:8080';

export const getApiUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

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

export const apiRequest = async (path, options = {}, { auth = 'required' } = {}) => {
  const url = `${getApiUrl()}${path}`;
  const initialToken = auth === 'none' ? null : getAccessToken();
  let response = await fetch(url, buildRequestInit(options, initialToken));

  const shouldRetryAuth = response.status === 401
    && (auth === 'required' || (auth === 'optional' && Boolean(initialToken)));

  if (shouldRetryAuth) {
    try {
      await refrescar();
      response = await fetch(url, buildRequestInit(options, getAccessToken()));
    } catch (error) {
      if (auth === 'optional') {
        response = await fetch(url, buildRequestInit(options, null));
      } else {
        throw error;
      }
    }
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
