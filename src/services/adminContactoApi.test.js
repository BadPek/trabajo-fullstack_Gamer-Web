import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken } from './authApi';
import {
  actualizarEstadoMensaje,
  eliminarMensaje,
  listarMensajes,
  obtenerMensaje,
} from './adminContactoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('adminContactoApi', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-admin');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('lista mensajes con paginación y filtros opcionales', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        content: [{ id: 'msg-1', estado: 'RECIBIDO' }],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
      }),
    });

    const result = await listarMensajes({
      page: 0,
      size: 20,
      status: 'RECIBIDO',
      from: '2026-04-01T00:00:00.000Z',
    });

    expect(result.content).toEqual([{ id: 'msg-1', estado: 'RECIBIDO' }]);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/contact-messages?page=0&size=20&status=RECIBIDO&from=2026-04-01T00%3A00%3A00.000Z',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-admin' }),
      })
    );
  });

  it('soporta obtenerMensaje, actualizarEstadoMensaje y eliminarMensaje', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'msg-1', estado: 'RECIBIDO' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'msg-1', estado: 'LEIDO' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
        text: async () => '',
      });

    await obtenerMensaje('msg-1');
    const updated = await actualizarEstadoMensaje('msg-1', 'LEIDO');
    await eliminarMensaje('msg-1');

    expect(updated).toEqual({ id: 'msg-1', estado: 'LEIDO' });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8080/api/v1/admin/contact-messages/msg-1',
      expect.objectContaining({ method: 'GET' })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8080/api/v1/admin/contact-messages/msg-1/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ estado: 'LEIDO' }),
      })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      'http://localhost:8080/api/v1/admin/contact-messages/msg-1',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
