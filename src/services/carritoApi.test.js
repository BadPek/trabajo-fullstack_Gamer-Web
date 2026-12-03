import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, refrescar } from './authApi';
import {
  agregarProducto,
  aplicarCupon,
  cambiarCantidad,
  cotizar,
  obtenerCarrito,
  quitarCupon,
  quitarProducto,
  vaciarCarrito,
} from './carritoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('carritoApi', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-cliente');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('obtiene el carrito con Bearer token', async () => {
    const cartPayload = {
      version: 2,
      items: [],
      coupon: null,
      subtotal: 0,
      discountAmount: 0,
      includedVat: 0,
      total: 0,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(cartPayload),
    });

    const result = await obtenerCarrito();

    expect(result).toEqual(cartPayload);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/cart',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-cliente' }),
      })
    );
  });

  it('ejecuta agregar, cambiar cantidad, quitar, vaciar, cupón y cotizar contra las rutas correctas', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    });

    await agregarProducto('uuid-1', 2);
    await cambiarCantidad('uuid-1', 3);
    await quitarProducto('uuid-1');
    await vaciarCarrito();
    await aplicarCupon('GAMER10');
    await quitarCupon();
    await cotizar();

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8080/api/v1/cart/items',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ productId: 'uuid-1', quantity: 2 }) })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8080/api/v1/cart/items/uuid-1',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ quantity: 3 }) })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      'http://localhost:8080/api/v1/cart/items/uuid-1',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      4,
      'http://localhost:8080/api/v1/cart',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      5,
      'http://localhost:8080/api/v1/cart/coupon',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ code: 'GAMER10' }) })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      6,
      'http://localhost:8080/api/v1/cart/coupon',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      7,
      'http://localhost:8080/api/v1/cart/quotes',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('traduce el error 404 al aplicar un cupón inválido al mensaje amigable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
      text: async () => JSON.stringify({ detail: 'No se encontró el recurso solicitado.' }),
    });

    await expect(aplicarCupon('FALSO')).rejects.toMatchObject({
      status: 404,
      message: 'El cupón no existe o está inactivo.',
    });
  });

  it('refresca una vez y reintenta si recibe 401', async () => {
    getAccessToken
      .mockReturnValueOnce('token-viejo')
      .mockReturnValueOnce('token-nuevo');
    refrescar.mockResolvedValue({ accessToken: 'token-nuevo' });

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 401, text: async () => '' })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ version: 1 }) });

    const data = await obtenerCarrito();

    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo');
    expect(data).toEqual({ version: 1 });
  });
});
