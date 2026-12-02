import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { dismissStorageWarning } from '@/utils/sessionStorageUtils';
import { refrescar } from '@/services/authApi';

vi.mock('@/services/catalogoApi', () => ({
  listarJuegos: vi.fn(() => Promise.resolve([])),
  obtenerJuego: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('@/services/authApi', () => ({
  SESSION_FLAG: 'gz_sesion_activa',
  getAccessToken: vi.fn(() => null),
  getUsuario: vi.fn(() => null),
  limpiarSesionMemoria: vi.fn(),
  tieneMarcaSesionActiva: vi.fn(() => localStorage.getItem('gz_sesion_activa') === '1'),
  suscribirSesion: vi.fn(() => () => {}),
  login: vi.fn(),
  registrar: vi.fn(),
  refrescar: vi.fn(() => Promise.resolve({
    accessToken: 'tok',
    user: { nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
  })),
  logout: vi.fn(() => Promise.resolve()),
}));

describe('App', () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    localStorage.clear();
    dismissStorageWarning();
    vi.clearAllMocks();
  });

  it('informa que se restableció el carrito guardado con datos dañados', async () => {
    sessionStorage.setItem('gz_carrito', '{');

    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Los datos guardados para el carrito estaban dañados y se restablecieron.'
    );
    expect(sessionStorage.getItem('gz_carrito')).toBe('[]');
    expect(refrescar).not.toHaveBeenCalled();
  });

  it('permite cerrar el aviso de almacenamiento', async () => {
    sessionStorage.setItem('gz_carrito', '{');
    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso de almacenamiento' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('llama refrescar() una vez al cargar la app si existe la marca gz_sesion_activa en localStorage', async () => {
    localStorage.setItem('gz_sesion_activa', '1');

    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('gz_sesion_activa')).toBeNull();
    expect(JSON.stringify(localStorage)).not.toContain('tok');
    expect(JSON.stringify(sessionStorage)).not.toContain('tok');
  });
});
