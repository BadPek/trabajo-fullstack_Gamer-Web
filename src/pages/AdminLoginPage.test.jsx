import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loginAdmin } from '@/services/authApi';
import { AdminLoginPage } from './AdminLoginPage';

vi.mock('@/services/authApi', () => ({
  loginAdmin: vi.fn(),
}));

const renderAdminLogin = () => render(
  <MemoryRouter initialEntries={['/admin/login']}>
    <Routes>
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<div>Panel Admin Destino</div>} />
    </Routes>
  </MemoryRouter>
);

describe('AdminLoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('valida que la contraseña tenga al menos 12 caracteres', async () => {
    const user = userEvent.setup();
    renderAdminLogin();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'admin-test@example.test');
    await user.type(screen.getByLabelText('Contraseña *'), 'corta123');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(screen.getByText('La contraseña debe tener al menos 12 caracteres.')).toBeInTheDocument();
    expect(loginAdmin).not.toHaveBeenCalled();
  });

  it('inicia sesión correctamente, redirige a /admin y no guarda el token en storage', async () => {
    const user = userEvent.setup();
    loginAdmin.mockResolvedValue({
      accessToken: 'jwt-solo-memoria',
      user: { correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' },
    });

    renderAdminLogin();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'admin-test@example.test');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234!');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Panel Admin Destino')).toBeInTheDocument();
    expect(loginAdmin).toHaveBeenCalledWith('admin-test@example.test', 'ClaveValida1234!');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('muestra el error cuando la cuenta no es de administrador', async () => {
    const user = userEvent.setup();
    loginAdmin.mockRejectedValue(new Error('Esta cuenta no es de administrador'));

    renderAdminLogin();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'cliente-test@example.test');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234!');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Esta cuenta no es de administrador');
  });

  it.each([
    ['Correo o contraseña incorrectos'],
    ['Demasiados intentos, espera un minuto'],
  ])('muestra el mensaje de error %s', async (message) => {
    const user = userEvent.setup();
    loginAdmin.mockRejectedValue(new Error(message));

    renderAdminLogin();

    await user.type(screen.getByLabelText(/Correo electrónico/i), 'admin-test@example.test');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234!');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });
});
