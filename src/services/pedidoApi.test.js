import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken } from './authApi';
import { crearPedido, misPedidos } from './pedidoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('pedidoApi', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-cliente');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('crearPedido envía POST /api/v1/orders con Idempotency-Key y Bearer', async () => {
    const orderResponse = {
      id: '12345678-aaaa-4bbb-8ccc-1234567890ab',
      estado: 'CREADO',
      moneda: 'CLP',
      total: 53991,
      creadoEn: '2026-12-03T01:00:00Z',
      items: [],
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      text: async () => JSON.stringify(orderResponse),
    });

    const result = await crearPedido(
      { cartVersion: 3, priceQuoteToken: 'quote-jwt' },
      'idem-uuid-1234'
    );

    expect(result).toEqual(orderResponse);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/orders',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer token-cliente',
          'Idempotency-Key': 'idem-uuid-1234',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ cartVersion: 3, priceQuoteToken: 'quote-jwt' }),
      })
    );
  });

  it('misPedidos consulta GET /api/v1/orders/me?size=20', async () => {
    const page = { content: [{ id: 'ord-1' }], page: 0, size: 20, totalElements: 1, totalPages: 1 };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(page),
    });

    const result = await misPedidos();

    expect(result).toEqual(page);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/orders/me?size=20',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-cliente' }),
      })
    );
  });
});
