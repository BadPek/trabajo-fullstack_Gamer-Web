import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { refrescar } from '@/services/authApi';

vi.mock('@/services/catalogoApi', () => ({
  listarJuegos: vi.fn(() => Promise.resolve([])),
  obtenerJuego: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('@/services/carritoApi', () => ({
  obtenerCarrito: vi.fn(() => Promise.resolve({
    version: 0,
    items: [],
    coupon: null,
    subtotal: 0,
    discountAmount: 0,
    includedVat: 0,
    total: 0,
  })),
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
    vi.clearAllMocks();
  });

  it('limpia claves viejas de carrito y cupón en sessionStorage al iniciar', async () => {
    sessionStorage.setItem('gz_carrito', '{');
    sessionStorage.setItem('gz_cupon', 'GAMER10');

    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    expect(sessionStorage.getItem('gz_carrito')).toBeNull();
    expect(sessionStorage.getItem('gz_cupon')).toBeNull();
    expect(refrescar).not.toHaveBeenCalled();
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
