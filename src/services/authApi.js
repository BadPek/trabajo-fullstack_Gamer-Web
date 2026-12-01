const DEFAULT_API_URL = 'http://localhost:8080';
export const ADMIN_SESSION_FLAG = 'gz_admin_activo';

let accessToken = null;
let adminUser = null;
let refreshPromise = null;
const sessionListeners = new Set();

const getApiUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

const setAdminSessionFlag = () => {
  try {
    sessionStorage.setItem(ADMIN_SESSION_FLAG, '1');
  } catch {
    // Ignorar si sessionStorage no está disponible.
  }
};

const clearAdminSessionFlag = () => {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_FLAG);
  } catch {
    // Ignorar si sessionStorage no está disponible.
  }
};

export const tieneMarcaAdminActiva = () => {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_FLAG) === '1';
  } catch {
    return false;
  }
};

const notifySessionChange = () => {
  sessionListeners.forEach((listener) => {
    try {
      listener(adminUser);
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

export const getAccessToken = () => accessToken;

export const getAdminUser = () => adminUser;

export const clearSession = () => {
  accessToken = null;
  adminUser = null;
  clearAdminSessionFlag();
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

export const loginAdmin = async (correo, password) => {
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
  if (data?.user?.rol !== 'ADMINISTRADOR') {
    accessToken = data?.accessToken || null;
    await logout();
    const error = new Error('Esta cuenta no es de administrador');
    error.status = 403;
    throw error;
  }

  accessToken = data.accessToken;
  adminUser = data.user;
  setAdminSessionFlag();
  notifySessionChange();
  return { accessToken, user: adminUser };
};

export const refrescar = () => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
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
      if (data?.user?.rol !== 'ADMINISTRADOR') {
        accessToken = data?.accessToken || null;
        await logout();
        const error = new Error('Esta cuenta no es de administrador');
        error.status = 403;
        throw error;
      }

      accessToken = data.accessToken;
      adminUser = data.user;
      setAdminSessionFlag();
      notifySessionChange();
      return { accessToken, user: adminUser };
    } catch (error) {
      clearSession();
      throw error;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};
