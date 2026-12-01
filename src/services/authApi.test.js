import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_SESSION_FLAG,
  clearSession,
  getAccessToken,
  getAdminUser,
  loginAdmin,
  logout,
  obtenerCsrf,
  refrescar,
  suscribirSesion,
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

  it('loginAdmin guarda el token solo en memoria, deja solo la marca en sessionStorage y avisa a suscriptores', async () => {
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
          user: { id: 'u-1', correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' },
        }),
      });

    const session = await loginAdmin('admin-test@example.test', 'ClaveDePrueba1234');
    unsubscribe();

    expect(session.accessToken).toBe('jwt-memoria-token');
    expect(getAccessToken()).toBe('jwt-memoria-token');
    expect(getAdminUser()).toEqual({ id: 'u-1', correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' });
    expect(listener).toHaveBeenCalledWith({
      id: 'u-1',
      correo: 'admin-test@example.test',
      rol: 'ADMINISTRADOR',
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(2, 'http://localhost:8080/api/v1/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-TOKEN': 'csrf-login',
      },
      body: JSON.stringify({ correo: 'admin-test@example.test', password: 'ClaveDePrueba1234' }),
    });
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.getItem(ADMIN_SESSION_FLAG)).toBe('1');
    expect(JSON.stringify(sessionStorage)).not.toContain('jwt-memoria-token');
    expect(JSON.stringify(sessionStorage)).not.toContain('admin-test@example.test');
  });

  it('rechaza cuentas sin rol ADMINISTRADOR, cierra la sesión y no deja marca en sessionStorage', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ token: 'csrf-1' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          accessToken: 'jwt-cliente',
          user: { id: 'u-2', correo: 'cliente-test@example.test', rol: 'CLIENTE' },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ token: 'csrf-logout' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
      });

    await expect(
      loginAdmin('cliente-test@example.test', 'ClaveDePrueba1234')
    ).rejects.toThrow('Esta cuenta no es de administrador');

    expect(getAccessToken()).toBeNull();
    expect(getAdminUser()).toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'csrf-logout' }),
      })
    );
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('traduce 401 y 429 en loginAdmin a sus mensajes exactos', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'c1' }) })
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'c2' }) })
      .mockResolvedValueOnce({ ok: false, status: 429 });

    await expect(loginAdmin('a@example.test', 'ClaveDePrueba1234'))
      .rejects.toThrow('Correo o contraseña incorrectos');

    await expect(loginAdmin('a@example.test', 'ClaveDePrueba1234'))
      .rejects.toThrow('Demasiados intentos, espera un minuto');
  });

  it('deduplica dos llamadas simultáneas a refrescar() haciendo un solo POST /auth/refresh', async () => {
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
        user: { id: 'u-1', correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' },
      }),
    });

    const [r1, r2] = await Promise.all([p1, p2]);
    unsubscribe();

    expect(r1).toEqual(r2);
    expect(getAccessToken()).toBe('jwt-refrescado');
    expect(listener).toHaveBeenCalledWith({
      id: 'u-1',
      correo: 'admin-test@example.test',
      rol: 'ADMINISTRADOR',
    });

    const refreshCalls = fetchSpy.mock.calls.filter(([url]) => url.endsWith('/api/v1/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.getItem(ADMIN_SESSION_FLAG)).toBe('1');
    expect(JSON.stringify(sessionStorage)).not.toContain('jwt-refrescado');
  });

  it('borra la marca de sessionStorage si refrescar() falla', async () => {
    sessionStorage.setItem(ADMIN_SESSION_FLAG, '1');
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-fail' }) })
      .mockResolvedValueOnce({ ok: false, status: 401 });

    await expect(refrescar()).rejects.toThrow('No se pudo refrescar la sesión.');
    expect(sessionStorage.getItem(ADMIN_SESSION_FLAG)).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });

  it('logout limpia la sesión, borra la marca de sessionStorage y notifica a suscriptores', async () => {
    sessionStorage.setItem(ADMIN_SESSION_FLAG, '1');
    const listener = vi.fn();
    const unsubscribe = suscribirSesion(listener);

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'csrf-out' }) })
      .mockResolvedValueOnce({ ok: true, status: 204 });

    await logout();
    unsubscribe();

    expect(getAccessToken()).toBeNull();
    expect(getAdminUser()).toBeNull();
    expect(sessionStorage.getItem(ADMIN_SESSION_FLAG)).toBeNull();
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
