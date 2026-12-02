import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, refrescar } from './authApi';
import { enviarMensajeContacto } from './contactoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('contactoApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('envía POST /api/v1/contact-messages sin Authorization cuando no hay sesión', async () => {
    getAccessToken.mockReturnValue(null);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      text: async () => JSON.stringify({ id: 'msg-1' }),
    });

    const payload = {
      nombre: 'Ana Gamer',
      correo: 'ana@gmail.com',
      asunto: 'Consulta',
      mensaje: 'Necesito ayuda',
    };
    const result = await enviarMensajeContacto(payload);

    expect(result).toEqual({ id: 'msg-1' });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/contact-messages');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBeUndefined();
    expect(init.body).toBe(JSON.stringify(payload));
  });

  it('adjunta Bearer y reintenta con refrescar() si hay sesión y responde 401', async () => {
    getAccessToken
      .mockReturnValueOnce('token-vencido')
      .mockReturnValueOnce('token-nuevo');
    refrescar.mockResolvedValue({ accessToken: 'token-nuevo' });

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 401, text: async () => '' })
      .mockResolvedValueOnce({ ok: true, status: 201, text: async () => JSON.stringify({ id: 'msg-2' }) });

    const result = await enviarMensajeContacto({
      nombre: 'Ana',
      correo: 'ana@gmail.com',
      asunto: 'Pedido',
      mensaje: 'Hola',
    });

    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][1].headers.Authorization).toBe('Bearer token-vencido');
    expect(fetchSpy.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo');
    expect(result).toEqual({ id: 'msg-2' });
  });

  it('traduce 429 al mensaje esperado', async () => {
    getAccessToken.mockReturnValue(null);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => JSON.stringify({ detail: 'Rate limit' }),
    });

    await expect(
      enviarMensajeContacto({
        nombre: 'Ana',
        correo: 'ana@gmail.com',
        asunto: 'Consulta',
        mensaje: 'Hola',
      })
    ).rejects.toThrow('Ya enviaste varios mensajes, intenta más tarde');
  });
});
