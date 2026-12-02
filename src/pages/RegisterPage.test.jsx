import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { RegisterPage } from './RegisterPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

const renderRegisterPage = () => render(
  <MemoryRouter initialEntries={['/registro']}>
    <Routes>
      <Route path="/registro" element={<RegisterPage />} />
      <Route path="/" element={<h1>Inicio de GamerZone</h1>} />
    </Routes>
  </MemoryRouter>
);

describe('RegisterPage', () => {
  const registrarMock = vi.fn();

  beforeEach(() => {
    registrarMock.mockReset();
    useSesion.mockReturnValue({
      usuario: null,
      cargando: false,
      login: vi.fn(),
      registrar: registrarMock,
      logout: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('valida los campos obligatorios, RUT y longitud de contraseña (12 a 128)', async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText('Contraseña *'), 'corta123');
    await user.click(screen.getByRole('button', { name: /Crear mi cuenta/i }));

    expect(screen.getByText('El RUT es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('Debe tener entre 12 y 128 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('La región es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('La comuna es obligatoria.')).toBeInTheDocument();
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it('registra correctamente enviando apellidos y password, y redirige a /', async () => {
    const user = userEvent.setup();
    registrarMock.mockResolvedValue({
      accessToken: 'tok-reg',
      user: { correo: 'ana@gmail.com', nombre: 'Ana', rol: 'CLIENTE' },
    });

    renderRegisterPage();

    await user.type(screen.getByLabelText('RUT *'), '19.011.022-2');
    await user.type(screen.getByLabelText('Nombre *'), 'Ana');
    await user.type(screen.getByLabelText('Apellidos *'), 'Gamer');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.type(screen.getByLabelText('Dirección de despacho *'), 'Calle 123');
    await user.selectOptions(screen.getByLabelText('Región *'), 'metropolitana');
    await user.selectOptions(screen.getByLabelText('Comuna *'), 'Santiago Centro');
    await user.click(screen.getByRole('button', { name: /Crear mi cuenta/i }));

    expect(registrarMock).toHaveBeenCalledWith({
      rut: '190110222',
      nombre: 'Ana',
      apellidos: 'Gamer',
      correo: 'ana@gmail.com',
      password: 'ClaveValida1234',
      region: 'metropolitana',
      comuna: 'Santiago Centro',
      direccion: 'Calle 123',
    });
    expect(await screen.findByRole('heading', { name: 'Inicio de GamerZone' })).toBeInTheDocument();
  });

  it('muestra el error 409 cuando el correo o RUT ya está registrado', async () => {
    const user = userEvent.setup();
    const conflictError = new Error('Este correo o RUT ya está registrado');
    conflictError.status = 409;
    registrarMock.mockRejectedValue(conflictError);

    renderRegisterPage();

    await user.type(screen.getByLabelText('RUT *'), '19.011.022-2');
    await user.type(screen.getByLabelText('Nombre *'), 'Ana');
    await user.type(screen.getByLabelText('Apellidos *'), 'Gamer');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Contraseña *'), 'ClaveValida1234');
    await user.type(screen.getByLabelText('Dirección de despacho *'), 'Calle 123');
    await user.selectOptions(screen.getByLabelText('Región *'), 'metropolitana');
    await user.selectOptions(screen.getByLabelText('Comuna *'), 'Santiago Centro');
    await user.click(screen.getByRole('button', { name: /Crear mi cuenta/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este correo o RUT ya está registrado');
  });
});
