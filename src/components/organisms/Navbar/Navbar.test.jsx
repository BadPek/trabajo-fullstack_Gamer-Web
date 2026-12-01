import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from './Navbar';

describe('Navbar', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra el menú del usuario autenticado y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    render(
      <MemoryRouter>
        <Navbar
          cartCount={0}
          currentUser={{ nombre: 'Ana', correo: 'ana@gmail.com' }}
          onLogout={onLogout}
        />
      </MemoryRouter>
    );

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
    expect(onLogout).toHaveBeenCalledOnce();
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('sin sesión de admin mantiene Iniciar sesión y Registrarse', () => {
    render(
      <MemoryRouter>
        <Navbar cartCount={0} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Registrarse' })).toHaveAttribute('href', '/registro');
    expect(screen.queryByText('Admin')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Panel' })).not.toBeInTheDocument();
  });

  it('con sesión de admin muestra badge Admin, Panel y Cerrar sesión que vuelve al inicio', async () => {
    const user = userEvent.setup();
    const onAdminLogout = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/productos']}>
        <Navbar
          cartCount={0}
          adminUser={{ correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' }}
          onAdminLogout={onAdminLogout}
        />
        <Routes>
          <Route path="/" element={<h1>Página Inicio</h1>} />
          <Route path="/productos" element={<h1>Catálogo</h1>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/admin');
    expect(screen.queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Registrarse' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(onAdminLogout).toHaveBeenCalledOnce();
    expect(await screen.findByRole('heading', { name: 'Página Inicio' })).toBeInTheDocument();
  });
});
