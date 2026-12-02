import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enviarMensajeContacto } from '@/services/contactoApi';
import { ContactPage } from './ContactPage';

vi.mock('@/services/contactoApi', () => ({
  enviarMensajeContacto: vi.fn(),
}));

describe('ContactPage', () => {
  beforeEach(() => {
    enviarMensajeContacto.mockResolvedValue({ id: 'msg-1' });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra errores al enviar el formulario vacío', async () => {
    const user = userEvent.setup();
    render(<ContactPage />);

    await user.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    expect(screen.getByText('Debes ingresar tu nombre.')).toBeInTheDocument();
    expect(screen.getByText('Debes ingresar tu correo.')).toBeInTheDocument();
    expect(screen.getByText('Debes ingresar un asunto.')).toBeInTheDocument();
    expect(screen.getByText('Debes escribir un mensaje.')).toBeInTheDocument();
    expect(enviarMensajeContacto).not.toHaveBeenCalled();
  });

  it('rechaza dominios de correo que no están permitidos', async () => {
    const user = userEvent.setup();
    render(<ContactPage />);

    await user.type(screen.getByLabelText('Nombre completo *'), 'Ana Gamer');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@hotmail.com');
    await user.type(screen.getByLabelText('Asunto *'), 'Consulta');
    await user.type(screen.getByLabelText('Mensaje *'), 'Necesito ayuda');
    await user.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    expect(screen.getByText(/Solo se permiten correos/)).toBeInTheDocument();
    expect(enviarMensajeContacto).not.toHaveBeenCalled();
  });

  it('envía el mensaje a la API, confirma éxito y limpia los campos', async () => {
    const user = userEvent.setup();
    render(<ContactPage />);

    await user.type(screen.getByLabelText('Nombre completo *'), 'Ana Gamer');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Asunto *'), 'Consulta');
    await user.type(screen.getByLabelText('Mensaje *'), 'Necesito ayuda');
    await user.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    expect(enviarMensajeContacto).toHaveBeenCalledWith({
      nombre: 'Ana Gamer',
      correo: 'ana@gmail.com',
      asunto: 'Consulta',
      mensaje: 'Necesito ayuda',
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      '¡Mensaje enviado con éxito! Te responderemos a la brevedad.'
    );
    expect(screen.getByLabelText('Nombre completo *')).toHaveValue('');
  });

  it('muestra el mensaje de error cuando la API devuelve 429 u otro error', async () => {
    const user = userEvent.setup();
    const rateLimitError = new Error('Ya enviaste varios mensajes, intenta más tarde');
    rateLimitError.status = 429;
    enviarMensajeContacto.mockRejectedValue(rateLimitError);

    render(<ContactPage />);

    await user.type(screen.getByLabelText('Nombre completo *'), 'Ana Gamer');
    await user.type(screen.getByLabelText('Correo electrónico *'), 'ana@gmail.com');
    await user.type(screen.getByLabelText('Asunto *'), 'Consulta');
    await user.type(screen.getByLabelText('Mensaje *'), 'Necesito ayuda');
    await user.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ya enviaste varios mensajes, intenta más tarde'
    );
  });
});
