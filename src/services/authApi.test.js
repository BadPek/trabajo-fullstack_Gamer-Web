import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  getAccessToken,
  getUsuario,
  login,
  logout,
  obtenerCsrf,
  refrescar,
  registrar,
  SESSION_FLAG,
  suscribirSesion,
  tieneMarcaSesionActiva,
} from './authApi';

describe('authApi', () => {
  beforeEach(() => {
    clearSession();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    clearSession();
    vi.restoreAllMocks();
  });

  it('obtenerCsrf solicita /api/v1/auth/csrf con credentials include', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ token: 'csrf-token-123' }),
    });

    const result = await obtenerCsrf();

    expect(result).toEqual({ token: 'csrf-token-123' });
    expect(fetchSpy).toHaveBeenCalledWith('http://localhost:8080/api/v1/auth/csrf', {
      method: 'GET',
      credentials: 'include',
    });
  });

  it('login guarda el token solo en memoria, deja solo gz_sesion_activa en localStorage y limpia restos de sessionStorage', async () => {
    sessionStorage.setItem(SESSION_FLAG, '1');
    const listener = vi.fn();
    const unsubscribe = suscribirSesion(listener);

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ token: 'csrf-login' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          accessToken: 'jwt-memoria-token',
          user: { id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
        }),
      });

    const session = await login('ana@gmail.com', 'ClaveDePrueba1234');
    unsubscribe();

    expect(session.accessToken).toBe('jwt-memoria-token');
    expect(getAccessToken()).toBe('jwt-memoria-token');
    expect(getUsuario()).toEqual({ id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' });
    expect(listener).toHaveBeenCalledWith({
      id: 'u-1',
      nombre: 'Ana',
      correo: 'ana@gmail.com',
      rol: 'CLIENTE',
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(2, 'http://localhost:8080/api/v1/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': 'csrf-login',
      },
      body: JSON.stringify({ correo: 'ana@gmail.com', password: 'ClaveDePrueba1234' }),
    });
    expect(sessionStorage.length).toBe(0);
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(SESSION_FLAG)).toBe('1');
    expect(JSON.stringify(localStorage)).not.toContain('jwt-memoria-token');
    expect(JSON.stringify(localStorage)).not.toContain('ana@gmail.com');
  });

  it('tieneMarcaSesionActiva lee localStorage y borra cualquier resto en sessionStorage', () => {
    sessionStorage.setItem(SESSION_FLAG, '1');
    expect(tieneMarcaSesionActiva()).toBe(false);
    expect(sessionStorage.getItem(SESSION_FLAG)).toBeNull();

    localStorage.setItem(SESSION_FLAG, '1');
    expect(tieneMarcaSesionActiva()).toBe(true);
  });

  it('traduce 401 y 429 en login a sus mensajes exactos', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'c1' }) })
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'c2' }) })
      .mockResolvedValueOnce({ ok: false, status: 429 });

    await expect(login('a@gmail.com', 'ClaveDePrueba1234'))
      .rejects.toThrow('Correo o contraseña incorrectos');

    await expect(login('a@gmail.com', 'ClaveDePrueba1234'))
      .rejects.toThrow('Demasiados intentos, espera un minuto');
  });

  it('registrar crea la cuenta, inicia sesión en memoria con marca en localStorage y maneja 409', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-reg' }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          accessToken: 'jwt-registro',
          user: { id: 'u-3', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
        }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-reg-2' }) })
      .mockResolvedValueOnce({ ok: false, status: 409 })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-reg-3' }) })
      .mockResolvedValueOnce({ ok: false, status: 429 });

    const payload = {
      rut: '190110222',
      nombre: 'Ana',
      apellidos: 'Gamer',
      correo: 'ana@gmail.com',
      password: 'ClaveDePrueba1234',
      region: 'metropolitana',
      comuna: 'Santiago Centro',
      direccion: 'Calle 123',
    };

    const session = await registrar(payload);

    expect(session.user.rol).toBe('CLIENTE');
    expect(getAccessToken()).toBe('jwt-registro');
    expect(localStorage.getItem(SESSION_FLAG)).toBe('1');
    expect(sessionStorage.length).toBe(0);
    expect(JSON.stringify(localStorage)).not.toContain('jwt-registro');
    expect(fetchSpy).toHaveBeenNthCalledWith(2, 'http://localhost:8080/api/v1/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': 'csrf-reg',
      },
      body: JSON.stringify(payload),
    });

    await expect(registrar(payload)).rejects.toThrow('Este correo o RUT ya está registrado');
    await expect(registrar(payload)).rejects.toThrow('Demasiados registros desde esta red, intenta más tarde');
  });

  it('deduplica dos llamadas simultáneas a refrescar() haciendo un solo POST /auth/refresh y usa Web Locks si existe', async () => {
    const lockRequestSpy = vi.fn((name, cb) => cb());
    const originalLocks = navigator.locks;
    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request: lockRequestSpy },
    });

    try {
      const listener = vi.fn();
      const unsubscribe = suscribirSesion(listener);

      let resolveRefresh;
      const refreshResponsePromise = new Promise((resolve) => {
        resolveRefresh = resolve;
      });

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
        if (url.endsWith('/api/v1/auth/csrf')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({ token: 'csrf-refresh' }),
          });
        }
        if (url.endsWith('/api/v1/auth/refresh')) {
          return refreshResponsePromise;
        }
        return Promise.reject(new Error(`Unexpected URL ${url}`));
      });

      const p1 = refrescar();
      const p2 = refrescar();

      expect(p1).toBe(p2);

      resolveRefresh({
        ok: true,
        status: 200,
        json: async () => ({
          accessToken: 'jwt-refrescado',
          user: { id: 'u-1', nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' },
        }),
      });

      const [r1, r2] = await Promise.all([p1, p2]);
      unsubscribe();

      expect(r1).toEqual(r2);
      expect(getAccessToken()).toBe('jwt-refrescado');
      expect(lockRequestSpy).toHaveBeenCalledTimes(1);
      expect(lockRequestSpy).toHaveBeenCalledWith('gz-refresh', expect.any(Function));
      expect(listener).toHaveBeenCalledWith({
        id: 'u-1',
        nombre: 'Admin',
        correo: 'admin@duoc.cl',
        rol: 'ADMINISTRADOR',
      });

      const refreshCalls = fetchSpy.mock.calls.filter(([url]) => url.endsWith('/api/v1/auth/refresh'));
      expect(refreshCalls).toHaveLength(1);
      expect(sessionStorage.length).toBe(0);
      expect(localStorage.length).toBe(1);
      expect(localStorage.getItem(SESSION_FLAG)).toBe('1');
      expect(JSON.stringify(localStorage)).not.toContain('jwt-refrescado');
    } finally {
      Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: originalLocks,
      });
    }
  });

  it('borra la marca de localStorage si refrescar() falla', async () => {
    localStorage.setItem(SESSION_FLAG, '1');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-fail' }) })
      .mockResolvedValueOnce({ ok: false, status: 401 });

    await expect(refrescar()).rejects.toThrow('No se pudo refrescar la sesión.');
    expect(localStorage.getItem(SESSION_FLAG)).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('logout limpia la sesión, borra la marca de localStorage y notifica a suscriptores', async () => {
    localStorage.setItem(SESSION_FLAG, '1');
    const listener = vi.fn();
    const unsubscribe = suscribirSesion(listener);

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-out' }) })
      .mockResolvedValueOnce({ ok: true, status: 204 });

    await logout();
    unsubscribe();

    expect(getAccessToken()).toBeNull();
    expect(getUsuario()).toBeNull();
    expect(localStorage.getItem(SESSION_FLAG)).toBeNull();
    expect(sessionStorage.getItem(SESSION_FLAG)).toBeNull();
    expect(listener).toHaveBeenCalledWith(null);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'csrf-out' }),
      })
    );
  });
});
