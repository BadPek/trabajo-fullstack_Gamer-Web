import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import {
  agregarProducto,
  aplicarCupon,
  cambiarCantidad,
  obtenerCarrito,
  quitarCupon,
  quitarProducto,
  vaciarCarrito,
} from '@/services/carritoApi';
import { useCart } from './useCart';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

vi.mock('@/services/carritoApi', () => ({
  obtenerCarrito: vi.fn(),
  agregarProducto: vi.fn(),
  cambiarCantidad: vi.fn(),
  quitarProducto: vi.fn(),
  vaciarCarrito: vi.fn(),
  aplicarCupon: vi.fn(),
  quitarCupon: vi.fn(),
}));

const serverCart = {
  version: 3,
  items: [
    {
      productId: 'a5000000-0000-4000-8000-000000000001',
      titulo: 'Elden Ring',
      imagen: 'src/img/elden_ring.jpg',
      precioUnitario: 59990,
      cantidad: 2,
      subtotal: 119980,
    },
  ],
  coupon: { code: 'GAMER10', discountPercent: 10 },
  subtotal: 119980,
  discountAmount: 11998,
  includedVat: 17240,
  total: 107982,
};

describe('useCart', () => {
  beforeEach(() => {
    sessionStorage.clear();
    useSesion.mockReturnValue({
      usuario: { id: 'u-1', correo: 'cliente@duoc.cl', rol: 'CLIENTE' },
      cargando: false,
    });
    obtenerCarrito.mockResolvedValue(serverCart);
    agregarProducto.mockResolvedValue({});
    cambiarCantidad.mockResolvedValue({});
    quitarProducto.mockResolvedValue(null);
    vaciarCarrito.mockResolvedValue(null);
    aplicarCupon.mockResolvedValue({});
    quitarCupon.mockResolvedValue(null);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('borra las claves viejas gz_carrito y gz_cupon de sessionStorage y carga GET /cart para CLIENTE', async () => {
    sessionStorage.setItem('gz_carrito', '[{"id":1}]');
    sessionStorage.setItem('gz_cupon', 'GAMER10');

    const { result } = renderHook(() => useCart());

    await waitFor(() => {
      expect(result.current.cartItems).toHaveLength(1);
    });

    expect(sessionStorage.getItem('gz_carrito')).toBeNull();
    expect(sessionStorage.getItem('gz_cupon')).toBeNull();
    expect(obtenerCarrito).toHaveBeenCalledTimes(1);
    expect(result.current.cartItems[0]).toEqual({
      id: 'a5000000-0000-4000-8000-000000000001',
      titulo: 'Elden Ring',
      imagen: 'src/img/elden_ring.jpg',
      precio: 59990,
      cantidad: 2,
      subtotal: 119980,
    });
    expect(result.current.coupon).toEqual({ code: 'GAMER10', discountPercent: 10 });
    expect(result.current.subtotal).toBe(119980);
    expect(result.current.discountAmount).toBe(11998);
    expect(result.current.includedVat).toBe(17240);
    expect(result.current.total).toBe(107982);
    expect(result.current.version).toBe(3);
    expect(result.current.totalCount).toBe(2);
  });

  it('mantiene el carrito vacío sin llamar al backend para visitantes o ADMINISTRADOR', () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });
    const guest = renderHook(() => useCart());
    expect(guest.result.current.cartItems).toEqual([]);
    expect(obtenerCarrito).not.toHaveBeenCalled();

    useSesion.mockReturnValue({
      usuario: { id: 'a-1', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
    });
    const admin = renderHook(() => useCart());
    expect(admin.result.current.cartItems).toEqual([]);
    expect(obtenerCarrito).not.toHaveBeenCalled();
  });

  it('limpia el estado del carrito al cerrar sesión', async () => {
    const { result, rerender } = renderHook(() => useCart());
    await waitFor(() => expect(result.current.cartItems).toHaveLength(1));

    useSesion.mockReturnValue({ usuario: null, cargando: false });
    rerender();

    expect(result.current.cartItems).toEqual([]);
    expect(result.current.total).toBe(0);
    expect(result.current.coupon).toBeNull();
  });

  it('ejecuta mutaciones contra carritoApi y recarga GET /cart después de cada una sin escribir sessionStorage', async () => {
    const { result } = renderHook(() => useCart());
    await waitFor(() => expect(result.current.cartItems).toHaveLength(1));

    await act(async () => {
      await result.current.addToCart({ id: 'uuid-2' }, 1);
    });
    expect(agregarProducto).toHaveBeenCalledWith('uuid-2', 1);

    await act(async () => {
      await result.current.updateQuantity('a5000000-0000-4000-8000-000000000001', 1);
    });
    expect(cambiarCantidad).toHaveBeenCalledWith('a5000000-0000-4000-8000-000000000001', 3);

    await act(async () => {
      await result.current.applyCoupon(' gamer10 ');
    });
    expect(aplicarCupon).toHaveBeenCalledWith('GAMER10');

    await act(async () => {
      await result.current.clearCoupon();
    });
    expect(quitarCupon).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.removeFromCart('a5000000-0000-4000-8000-000000000001');
    });
    expect(quitarProducto).toHaveBeenCalledWith('a5000000-0000-4000-8000-000000000001');

    await act(async () => {
      await result.current.clearCart();
    });
    expect(vaciarCarrito).toHaveBeenCalledTimes(1);

    expect(obtenerCarrito).toHaveBeenCalledTimes(7); // 1 inicial + 6 recargas
    expect(sessionStorage.getItem('gz_carrito')).toBeNull();
    expect(sessionStorage.getItem('gz_cupon')).toBeNull();
  });
});
