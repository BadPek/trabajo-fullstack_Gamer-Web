import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getAccessToken, SESSION_FLAG } from '@/services/authApi';
import { SesionProvider, useSesion } from './SesionContext';

const SesionConsumer = () => {
  const { usuario, cargando } = useSesion();
  return (
    <div>
      <span data-testid="loading">{String(cargando)}</span>
      <span data-testid="user">{usuario ? usuario.correo : 'anon'}</span>
    </div>
  );
};

describe('SesionContext sincronización entre pestañas', () => {
  beforeEach(() => {
    clearSession();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    clearSession();
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('al aparecer gz_sesion_activa en otra pestaña llama refrescar() y abre la sesión; al desaparecer la cierra en memoria', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url.endsWith('/api/v1/auth/csrf')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({ token: 'csrf-sync' }),
        });
      }
      if (url.endsWith('/api/v1/auth/refresh')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            accessToken: 'jwt-sync-pestana',
            user: { id: 'u-9', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
          }),
        });
      }
      return Promise.reject(new Error(`Unexpected URL ${url}`));
    });

    render(
      <SesionProvider>
        <SesionConsumer />
      </SesionProvider>
    );

    expect(screen.getByTestId('user')).toHaveTextContent('anon');

    // Simula login en otra pestaña (aparece gz_sesion_activa="1")
    await act(async () => {
      localStorage.setItem(SESSION_FLAG, '1');
      window.dispatchEvent(new StorageEvent('storage', {
        key: SESSION_FLAG,
        oldValue: null,
        newValue: '1',
      }));
    });

    expect(await screen.findByTestId('user')).toHaveTextContent('ana@gmail.com');
    expect(getAccessToken()).toBe('jwt-sync-pestana');
    expect(
      fetchSpy.mock.calls.filter(([url]) => url.endsWith('/api/v1/auth/refresh'))
    ).toHaveLength(1);
    expect(JSON.stringify(localStorage)).not.toContain('jwt-sync-pestana');
    expect(sessionStorage.length).toBe(0);

    // Simula logout en otra pestaña (desaparece gz_sesion_activa)
    await act(async () => {
      localStorage.removeItem(SESSION_FLAG);
      window.dispatchEvent(new StorageEvent('storage', {
        key: SESSION_FLAG,
        oldValue: '1',
        newValue: null,
      }));
    });

    expect(screen.getByTestId('user')).toHaveTextContent('anon');
    expect(getAccessToken()).toBeNull();
  });
});
