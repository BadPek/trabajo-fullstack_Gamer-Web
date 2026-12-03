const DEFAULT_API_URL = 'http://localhost:8080';
export const SESSION_FLAG = 'gz_sesion_activa';
const REFRESH_LOCK_NAME = 'gz-refresh';

let accessToken = null;
let usuarioActual = null;
let refreshPromise = null;
const sessionListeners = new Set();

const getApiUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

const removeLegacySessionFlag = () => {
  try {
    sessionStorage.removeItem(SESSION_FLAG);
  } catch {
    // Ignorar si sessionStorage no está disponible.
  }
};

const setSessionFlag = () => {
  removeLegacySessionFlag();
  try {
    localStorage.setItem(SESSION_FLAG, '1');
  } catch {
    // Ignorar si localStorage no está disponible.
  }
};

const clearSessionFlag = () => {
  removeLegacySessionFlag();
  try {
    localStorage.removeItem(SESSION_FLAG);
  } catch {
    // Ignorar si localStorage no está disponible.
  }
};

export const tieneMarcaSesionActiva = () => {
  removeLegacySessionFlag();
  try {
    return localStorage.getItem(SESSION_FLAG) === '1';
  } catch {
    return false;
  }
};

const notifySessionChange = () => {
  sessionListeners.forEach((listener) => {
    try {
      listener(usuarioActual);
    } catch {
      // No interrumpir otros suscriptores.
    }
  });
};

export const suscribirSesion = (listener) => {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
};

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const setSession = (token, user) => {
  accessToken = token;
  usuarioActual = user;
  setSessionFlag();
  notifySessionChange();
};

export const limpiarSesionMemoria = () => {
  accessToken = null;
  usuarioActual = null;
  notifySessionChange();
};

export const getAccessToken = () => accessToken;

export const getUsuario = () => usuarioActual;

export const clearSession = () => {
  accessToken = null;
  usuarioActual = null;
  clearSessionFlag();
  notifySessionChange();
};

export const obtenerCsrf = async () => {
  const response = await fetch(`${getApiUrl()}/api/v1/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });

  if (!response.ok) {
    const error = new Error('No se pudo obtener el token CSRF.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return { token: data.token };
};

export const logout = async () => {
  const currentToken = accessToken;
  clearSession();

  try {
    const { token } = await obtenerCsrf();
    const headers = { 'X-CSRF-TOKEN': token };
    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    }
    await fetch(`${getApiUrl()}/api/v1/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers,
    });
  } catch {
    // La sesión en memoria ya fue limpiada.
  }
};

export const login = async (correo, password) => {
  const { token } = await obtenerCsrf();
  const response = await fetch(`${getApiUrl()}/api/v1/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': token,
    },
    body: JSON.stringify({ correo, password }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      const error = new Error('Correo o contraseña incorrectos');
      error.status = 401;
      throw error;
    }
    if (response.status === 429) {
      const error = new Error('Demasiados intentos, espera un minuto');
      error.status = 429;
      throw error;
    }
    const body = await parseJsonSafe(response);
    const error = new Error(body?.detail || body?.message || 'No se pudo iniciar sesión.');
    error.status = response.status;
    error.fieldErrors = body?.fieldErrors || body?.errors || [];
    throw error;
  }

  const data = await response.json();
  setSession(data.accessToken, data.user);
  return { accessToken: data.accessToken, user: data.user };
};

export const registrar = async (datos) => {
  const { token } = await obtenerCsrf();
  const response = await fetch(`${getApiUrl()}/api/v1/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': token,
    },
    body: JSON.stringify(datos),
  });

  if (!response.ok) {
    if (response.status === 409) {
      const error = new Error('Este correo o RUT ya está registrado');
      error.status = 409;
      throw error;
    }
    if (response.status === 429) {
      const error = new Error('Demasiados registros desde esta red, intenta más tarde');
      error.status = 429;
      throw error;
    }
    const body = await parseJsonSafe(response);
    const error = new Error(body?.detail || body?.message || 'No se pudo completar el registro.');
    error.status = response.status;
    error.fieldErrors = body?.fieldErrors || body?.errors || [];
    throw error;
  }

  const data = await response.json();
  setSession(data.accessToken, data.user);
  return { accessToken: data.accessToken, user: data.user };
};

const ejecutarRefresh = async () => {
  const { token } = await obtenerCsrf();
  const response = await fetch(`${getApiUrl()}/api/v1/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-CSRF-TOKEN': token,
    },
  });

  if (!response.ok) {
    clearSession();
    const error = new Error('No se pudo refrescar la sesión.');
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  setSession(data.accessToken, data.user);
  return { accessToken: data.accessToken, user: data.user };
};

export const refrescar = () => {
  if (refreshPromise) {
    return refreshPromise;
  }

  const run = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function') {
      return navigator.locks.request(REFRESH_LOCK_NAME, () => ejecutarRefresh());
    }
    return ejecutarRefresh();
  };

  refreshPromise = run()
    .catch((error) => {
      clearSession();
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};
