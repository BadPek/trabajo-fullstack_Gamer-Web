import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { LoginPage } from './LoginPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

const renderLoginPage = (initialEntry = '/login') => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<h1>Inicio de GamerZone</h1>} />
      <Route path="/productos" element={<h1>Catálogo Destino</h1>} />
      <Route path="/admin" element={<h1>Panel de Administración</h1>} />
    </Routes>
  </MemoryRouter>
);

describe('LoginPage', () => {
  const loginMock = vi.fn();

  beforeEach(() => {
    loginMock.mockReset();
    useSesion.mockReturnValue({
      usuario: null,
      cargando: false,
      login: loginMock,
      registrar: vi.fn(),
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('valida el formato del correo y la longitud de la contraseña (12 a 128) y no muestra cuenta demo', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    expect(screen.queryByText(/estudiante@duoc\.cl/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@hotmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'corta123');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(screen.getByText(/Solo se permiten correos/)).toBeInTheDocument();
    expect(screen.getByText('Debe tener entre 12 y 128 caracteres.')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('redirige a / cuando inicia sesión un CLIENTE', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      accessToken: 'tok-cliente',
      user: { correo: 'ana@gmail.com', nombre: 'Ana', rol: 'CLIENTE' },
    });

    renderLoginPage();

    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(loginMock).toHaveBeenCalledWith('ana@gmail.com', 'ClaveValida1234');
    expect(await screen.findByRole('heading', { name: 'Inicio de GamerZone' })).toBeInTheDocument();
  });

  it('muestra el mensaje de redirección y vuelve a state.from si inicia sesión un CLIENTE', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      accessToken: 'tok-cliente',
      user: { correo: 'ana@gmail.com', nombre: 'Ana', rol: 'CLIENTE' },
    });

    renderLoginPage({
      pathname: '/login',
      state: { from: '/productos', mensaje: 'Inicia sesión para usar el carrito' },
    });

    expect(screen.getByRole('status')).toHaveTextContent('Inicia sesión para usar el carrito');

    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByRole('heading', { name: 'Catálogo Destino' })).toBeInTheDocument();
  });

  it('redirige a /admin cuando inicia sesión un ADMINISTRADOR', async () => {
    const user = userEvent.setup();
    loginMock.mockResolvedValue({
      accessToken: 'tok-admin',
      user: { correo: 'admin-test@duoc.cl', nombre: 'Admin', rol: 'ADMINISTRADOR' },
    });

    renderLoginPage();

    await user.type(screen.getByLabelText('Correo electrónico *'), 'admin-test@duoc.cl');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(loginMock).toHaveBeenCalledWith('admin-test@duoc.cl', 'ClaveValida1234');
    expect(await screen.findByRole('heading', { name: 'Panel de Administración' })).toBeInTheDocument();
  });

  it.each([
    ['Correo o contraseña incorrectos'],
    ['Demasiados intentos, espera un minuto'],
  ])('muestra el error %s devuelto por la API', async (message) => {
    const user = userEvent.setup();
    loginMock.mockRejectedValue(new Error(message));

    renderLoginPage();

    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.click(screen.getByRole('button', { name: /Ingresar/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });
});
