import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { GuestRoute } from './GuestRoute';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

const renderGuestRoute = (initialEntry) => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <Routes>
      <Route path="/" element={<h1>Inicio GamerZone</h1>} />
      <Route path="/productos" element={<h1>Catálogo GamerZone</h1>} />
      <Route path="/admin" element={<h1>Panel Admin</h1>} />
      <Route
        path="/login"
        element={(
          <GuestRoute>
            <h1>Formulario Login</h1>
          </GuestRoute>
        )}
      />
      <Route
        path="/registro"
        element={(
          <GuestRoute>
            <h1>Formulario Registro</h1>
          </GuestRoute>
        )}
      />
    </Routes>
  </MemoryRouter>
);

describe('GuestRoute', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it.each([
    ['/login', 'Formulario Login'],
    ['/registro', 'Formulario Registro'],
  ])('muestra Cargando... sin redirigir en %s mientras la sesión está cargando', (path, heading) => {
    useSesion.mockReturnValue({ usuario: null, cargando: true });

    renderGuestRoute(path);

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: heading })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Inicio GamerZone' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Panel Admin' })).not.toBeInTheDocument();
  });

  it.each([
    ['/login', 'Formulario Login'],
    ['/registro', 'Formulario Registro'],
  ])('sin sesión muestra el formulario en %s', (path, heading) => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });

    renderGuestRoute(path);

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it.each(['/login', '/registro'])('con sesión de CLIENTE redirige %s a /', (path) => {
    useSesion.mockReturnValue({
      usuario: { correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });

    renderGuestRoute(path);

    expect(screen.getByRole('heading', { name: 'Inicio GamerZone' })).toBeInTheDocument();
  });

  it('con sesión de CLIENTE y state.from en /login redirige a state.from', () => {
    useSesion.mockReturnValue({
      usuario: { correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });

    renderGuestRoute({ pathname: '/login', state: { from: '/productos' } });

    expect(screen.getByRole('heading', { name: 'Catálogo GamerZone' })).toBeInTheDocument();
  });

  it.each(['/login', '/registro'])('con sesión de ADMINISTRADOR redirige %s a /admin', (path) => {
    useSesion.mockReturnValue({
      usuario: { correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
    });

    renderGuestRoute(path);

    expect(screen.getByRole('heading', { name: 'Panel Admin' })).toBeInTheDocument();
  });
});
