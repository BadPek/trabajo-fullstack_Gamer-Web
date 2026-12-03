import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, refrescar } from './authApi';
import { listarPedidos, obtenerPedido } from './adminPedidoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('adminPedidoApi', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-admin');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('envía paginación y filtros de fecha/estado en listarPedidos', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        content: [{ id: 'ord-1', total: 59990 }],
        page: 1,
        size: 10,
        totalElements: 11,
        totalPages: 2,
      }),
    });

    const result = await listarPedidos({
      page: 1,
      size: 10,
      status: 'REGISTRADO_SIN_PAGO',
      from: '2026-04-01T00:00:00.000Z',
      to: '2026-04-30T23:59:59.999Z',
    });

    expect(result).toEqual({
      content: [{ id: 'ord-1', total: 59990 }],
      page: 1,
      size: 10,
      totalElements: 11,
      totalPages: 2,
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/orders?page=1&size=10&status=REGISTRADO_SIN_PAGO&from=2026-04-01T00%3A00%3A00.000Z&to=2026-04-30T23%3A59%3A59.999Z',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-admin' }),
      })
    );
  });

  it('consulta el detalle de un pedido con obtenerPedido', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ id: 'ord-1', estado: 'REGISTRADO_SIN_PAGO', total: 53991 }),
    });

    const order = await obtenerPedido(' ord-1 ');

    expect(order).toEqual({ id: 'ord-1', estado: 'REGISTRADO_SIN_PAGO', total: 53991 });
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/orders/ord-1',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('reintenta tras 401 refrescando el token', async () => {
    getAccessToken
      .mockReturnValueOnce('token-viejo')
      .mockReturnValueOnce('token-nuevo');
    refrescar.mockResolvedValue({ accessToken: 'token-nuevo' });

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 401, text: async () => '' })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
      });

    await listarPedidos();

    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo');
  });
});
