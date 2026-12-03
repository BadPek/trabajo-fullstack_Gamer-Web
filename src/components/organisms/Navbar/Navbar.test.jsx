import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { Navbar } from './Navbar';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

describe('Navbar', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('sin sesión muestra Iniciar sesión y Registrarse', () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false, logout: vi.fn() });

    render(
      <MemoryRouter>
        <Navbar cartCount={0} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Registrarse' })).toHaveAttribute('href', '/registro');
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Panel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Mis pedidos' })).not.toBeInTheDocument();
  });

  it('con sesión de CLIENTE muestra el menú desplegable con su nombre y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    useSesion.mockReturnValue({
      usuario: { nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
      logout: logoutMock,
    });

    render(
      <MemoryRouter initialEntries={['/productos']}>
        <Navbar cartCount={0} />
        <Routes>
          <Route path="/" element={<h1>Página Inicio</h1>} />
          <Route path="/productos" element={<h1>Catálogo</h1>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Panel' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mis pedidos' })).toHaveAttribute('href', '/mis-pedidos');

    const menuButton = screen.getByRole('button', { name: 'Hola, Ana' });
    const logoutButton = screen.getByRole('button', { name: 'Cerrar sesión' });
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(logoutButton.parentElement).not.toHaveClass('show');

    await user.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(logoutButton.parentElement).toHaveClass('show');

    await user.keyboard('{Escape}');
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveFocus();

    await user.click(menuButton);
    await user.click(logoutButton);
    expect(logoutMock).toHaveBeenCalledOnce();
    expect(await screen.findByRole('heading', { name: 'Página Inicio' })).toBeInTheDocument();
  });

  it('con sesión de ADMINISTRADOR muestra badge Admin, Panel y menú con nombre y Cerrar sesión', async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    useSesion.mockReturnValue({
      usuario: { nombre: 'Carlos', correo: 'admin-test@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
      logout: logoutMock,
    });

    render(
      <MemoryRouter initialEntries={['/productos']}>
        <Navbar cartCount={0} />
        <Routes>
          <Route path="/" element={<h1>Página Inicio</h1>} />
          <Route path="/productos" element={<h1>Catálogo</h1>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/admin');
    expect(screen.queryByRole('link', { name: 'Mis pedidos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Carrito/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Registrarse' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hola, Carlos' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(await screen.findByRole('heading', { name: 'Página Inicio' })).toBeInTheDocument();
  });

  it('muestra Hola, Administrador cuando el admin no tiene nombre', () => {
    useSesion.mockReturnValue({
      usuario: { nombre: null, correo: 'admin-test@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <Navbar cartCount={2} />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Hola, Administrador' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Carrito/i })).not.toBeInTheDocument();
  });
});
