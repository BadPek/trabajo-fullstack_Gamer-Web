import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { AdminRoute } from './AdminRoute';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

const renderAdminRoute = () => render(
  <MemoryRouter initialEntries={['/admin']}>
    <Routes>
      <Route path="/login" element={<h1>Pantalla Login</h1>} />
      <Route
        path="/admin"
        element={(
          <AdminRoute>
            <h1>Contenido Admin</h1>
          </AdminRoute>
        )}
      />
    </Routes>
  </MemoryRouter>
);

describe('AdminRoute', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra Cargando... sin redirigir mientras la sesión se está cargando', () => {
    useSesion.mockReturnValue({ usuario: null, cargando: true });

    renderAdminRoute();

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Pantalla Login' })).not.toBeInTheDocument();
  });

  it('redirige a /login cuando no hay sesión', () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });

    renderAdminRoute();

    expect(screen.getByRole('heading', { name: 'Pantalla Login' })).toBeInTheDocument();
  });

  it('muestra aviso de permisos cuando el usuario es CLIENTE', () => {
    useSesion.mockReturnValue({
      usuario: { correo: 'cliente@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });

    renderAdminRoute();

    expect(screen.getByRole('alert')).toHaveTextContent('No tienes permisos para ver esta página');
    expect(screen.queryByRole('heading', { name: 'Contenido Admin' })).not.toBeInTheDocument();
  });

  it('muestra el contenido cuando el usuario es ADMINISTRADOR', () => {
    useSesion.mockReturnValue({
      usuario: { correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
    });

    renderAdminRoute();

    expect(screen.getByRole('heading', { name: 'Contenido Admin' })).toBeInTheDocument();
  });
});
