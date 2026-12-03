import { useCallback, useEffect, useRef, useState } from 'react';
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

const LEGACY_KEYS = ['gz_carrito', 'gz_cupon'];

const EMPTY_CART = {
  version: 0,
  cartItems: [],
  coupon: null,
  subtotal: 0,
  discountAmount: 0,
  includedVat: 0,
  total: 0,
};

const clearLegacyCartStorage = () => {
  try {
    LEGACY_KEYS.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Ignorar si sessionStorage no está disponible.
  }
};

const mapServerCart = (data) => {
  if (!data) return EMPTY_CART;
  const cartItems = Array.isArray(data.items)
    ? data.items.map((item) => ({
        id: item.productId,
        titulo: item.titulo,
        imagen: item.imagen,
        precio: item.precioUnitario,
        cantidad: item.cantidad,
        subtotal: item.subtotal,
      }))
    : [];

  return {
    version: data.version ?? 0,
    cartItems,
    coupon: data.coupon || null,
    subtotal: data.subtotal ?? 0,
    discountAmount: data.discountAmount ?? 0,
    includedVat: data.includedVat ?? 0,
    total: data.total ?? 0,
  };
};

export const useCart = () => {
  const { usuario, cargando: sesionCargando } = useSesion();
  const esCliente = usuario?.rol === 'CLIENTE';

  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const busyRef = useRef(false);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  const reloadCart = useCallback(async () => {
    if (!esCliente) {
      setCart(EMPTY_CART);
      setError('');
      return EMPTY_CART;
    }

    setLoading(true);
    setError('');
    try {
      const data = await obtenerCarrito();
      const mapped = mapServerCart(data);
      setCart(mapped);
      return mapped;
    } catch (err) {
      setError(err?.message || 'No se pudo cargar el carrito.');
      return cartRef.current;
    } finally {
      setLoading(false);
    }
  }, [esCliente]);

  useEffect(() => {
    clearLegacyCartStorage();
  }, []);

  useEffect(() => {
    if (sesionCargando) return;
    if (!esCliente) {
      setCart(EMPTY_CART);
      setError('');
      setLoading(false);
      return;
    }
    reloadCart();
  }, [esCliente, usuario?.id, sesionCargando, reloadCart]);

  const runMutation = useCallback(async (mutationFn) => {
    if (!esCliente || busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await mutationFn();
      const data = await obtenerCarrito();
      setCart(mapServerCart(data));
      return true;
    } catch (err) {
      setError(err?.message || 'No se pudo actualizar el carrito.');
      throw err;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [esCliente]);

  const addToCart = useCallback(async (product, quantity = 1) => {
    const productId = product?.id ?? product;
    const qty = Math.min(99, Math.max(1, Number(quantity) || 1));
    return runMutation(() => agregarProducto(productId, qty));
  }, [runMutation]);

  const updateQuantity = useCallback(async (productId, change) => {
    const currentItem = cartRef.current.cartItems.find((item) => item.id === productId);
    if (!currentItem) return false;
    const nextQty = currentItem.cantidad + change;
    if (nextQty <= 0) {
      return runMutation(() => quitarProducto(productId));
    }
    return runMutation(() => cambiarCantidad(productId, Math.min(99, nextQty)));
  }, [runMutation]);

  const removeFromCart = useCallback(
    async (productId) => runMutation(() => quitarProducto(productId)),
    [runMutation]
  );

  const clearCart = useCallback(
    async () => runMutation(() => vaciarCarrito()),
    [runMutation]
  );

  const applyCoupon = useCallback(
    async (code) => {
      const normalized = code.trim().toUpperCase();
      return runMutation(() => aplicarCupon(normalized));
    },
    [runMutation]
  );

  const clearCoupon = useCallback(
    async () => runMutation(() => quitarCupon()),
    [runMutation]
  );

  const totalCount = cart.cartItems.reduce((sum, item) => sum + item.cantidad, 0);

  return {
    cartItems: cart.cartItems,
    coupon: cart.coupon,
    subtotal: cart.subtotal,
    discountAmount: cart.discountAmount,
    includedVat: cart.includedVat,
    total: cart.total,
    version: cart.version,
    totalCount,
    loading,
    busy,
    error,
    reloadCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    clearCoupon,
  };
};
