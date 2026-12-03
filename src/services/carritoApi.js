import { apiRequest } from './apiClient';

export const obtenerCarrito = () => apiRequest('/api/v1/cart', { method: 'GET' });

export const agregarProducto = (productId, quantity = 1) => apiRequest('/api/v1/cart/items', {
  method: 'POST',
  body: JSON.stringify({ productId, quantity }),
});

export const cambiarCantidad = (productId, quantity) => apiRequest(
  `/api/v1/cart/items/${encodeURIComponent(productId)}`,
  {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  }
);

export const quitarProducto = (productId) => apiRequest(
  `/api/v1/cart/items/${encodeURIComponent(productId)}`,
  { method: 'DELETE' }
);

export const vaciarCarrito = () => apiRequest('/api/v1/cart', { method: 'DELETE' });

export const aplicarCupon = async (code) => {
  try {
    return await apiRequest('/api/v1/cart/coupon', {
      method: 'PUT',
      body: JSON.stringify({ code }),
    });
  } catch (error) {
    if (error?.status === 404) {
      const notFoundError = new Error('El cupón no existe o está inactivo.');
      notFoundError.status = 404;
      throw notFoundError;
    }
    throw error;
  }
};

export const quitarCupon = () => apiRequest('/api/v1/cart/coupon', { method: 'DELETE' });

export const cotizar = () => apiRequest('/api/v1/cart/quotes', { method: 'POST' });
