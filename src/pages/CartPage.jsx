import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '@/utils/imageUtils';
import { DiscountCoupon } from '@/components/molecules/DiscountCoupon/DiscountCoupon';
import { cotizar } from '@/services/carritoApi';
import { crearPedido } from '@/services/pedidoApi';

export const generateUuidV4 = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const CartPage = ({
  cartItems = [],
  coupon = null,
  subtotal = 0,
  discountAmount = 0,
  includedVat = 0,
  total = 0,
  version = 0,
  loading = false,
  busy = false,
  error = '',
  currentUser = null,
  onApplyCoupon,
  onClearCart,
  onClearCoupon,
  onRemoveItem,
  onUpdateQuantity,
  onReloadCart,
}) => {
  const [paying, setPaying] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');
  const idempotencyKeyRef = useRef(null);

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [version]);

  if (currentUser?.rol === 'ADMINISTRADOR') {
    return (
      <div className="alert alert-info rounded-4 p-4" role="status">
        El administrador no usa el carrito.{' '}
        <Link to="/admin" className="alert-link fw-bold">Ir al Panel</Link>.
      </div>
    );
  }

  const handleClearCart = async () => {
    if (!window.confirm('¿Estás seguro de que deseas vaciar tu carrito de compras?')) return;
    setCheckoutError('');
    setOrderConfirmation(null);
    try {
      await onClearCart();
    } catch (err) {
      setCheckoutError(err?.message || 'No se pudo vaciar el carrito.');
    }
  };

  const handleCheckout = async () => {
    if (!currentUser || cartItems.length === 0 || paying || busy) return;

    setPaying(true);
    setCheckoutError('');
    setOrderConfirmation(null);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateUuidV4();
    }

    try {
      const quote = await cotizar();
      const order = await crearPedido(
        {
          cartVersion: quote.cartVersion,
          priceQuoteToken: quote.priceQuoteToken,
        },
        idempotencyKeyRef.current
      );

      idempotencyKeyRef.current = null;
      setOrderConfirmation({
        shortId: String(order.id || '').slice(0, 8),
        total: order.total ?? total,
        estado: order.estado || 'CREADO',
      });
      if (onReloadCart) {
        await onReloadCart();
      }
    } catch (err) {
      setCheckoutError(err?.message || 'No se pudo completar el pago. Intenta nuevamente.');
      if (onReloadCart) {
        await onReloadCart();
      }
    } finally {
      setPaying(false);
    }
  };

  const controlsDisabled = busy || paying;
  const couponCode = typeof coupon === 'string' ? coupon : (coupon?.code || '');
  const discountPercent = typeof coupon === 'object' && coupon?.discountPercent
    ? coupon.discountPercent
    : 10;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h1 className="text-purple fw-bold mb-0">
          <i className="bi bi-cart3 me-2"></i>Mi Carrito de Compras
        </h1>
        {cartItems.length > 0 && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={handleClearCart}
            disabled={controlsDisabled}
          >
            <i className="bi bi-trash3 me-1"></i>Vaciar carrito
          </button>
        )}
      </div>

      {orderConfirmation && (
        <div className="alert alert-success" role="status">
          Pedido registrado: N° {orderConfirmation.shortId} por $
          {Number(orderConfirmation.total).toLocaleString('es-CL')} (estado {orderConfirmation.estado}).{' '}
          <Link to="/mis-pedidos" className="alert-link fw-bold">Ver mis pedidos</Link>.
        </div>
      )}

      {(checkoutError || error) && (
        <div className="alert alert-danger" role="alert">
          {checkoutError || error}
        </div>
      )}

      {!currentUser ? (
        <div className="alert alert-info rounded-4 p-4 text-center">
          Inicia sesión para ver y guardar tus productos en el carrito.{' '}
          <Link
            to="/login"
            state={{ from: '/carrito', mensaje: 'Inicia sesión para usar el carrito' }}
            className="fw-bold"
          >
            Iniciar sesión
          </Link>.
        </div>
      ) : loading && cartItems.length === 0 ? (
        <p className="text-muted">Cargando...</p>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            {cartItems.length === 0 ? (
              <div className="alert alert-info rounded-4 p-4 text-center">
                Tu carrito está vacío. <Link to="/productos" className="fw-bold">Explora nuestro catálogo aquí</Link>.
              </div>
            ) : (
              <>
                {cartItems.map((item) => (
                  <article key={item.id} className="card border-0 shadow-sm p-3 mb-3 rounded-4">
                    <div className="row align-items-center g-3">
                      <div className="col-3 col-sm-2">
                        <img src={getImageUrl(item.imagen)} alt={item.titulo} className="cart-item-image rounded-3" />
                      </div>
                      <div className="col-9 col-sm-4">
                        <h2 className="h6 fw-bold mb-1">{item.titulo}</h2>
                        <span className="text-purple fw-bold">${Number(item.precio).toLocaleString('es-CL')} c/u</span>
                      </div>
                      <div className="col-7 col-sm-4">
                        <div className="input-group input-group-sm quantity-control">
                          <button
                            type="button"
                            className="btn btn-outline-purple"
                            aria-label={`Restar una unidad de ${item.titulo}`}
                            disabled={controlsDisabled}
                            onClick={() => onUpdateQuantity(item.id, -1)}
                          >
                            -
                          </button>
                          <span className="input-group-text fw-bold" aria-label={`Cantidad: ${item.cantidad}`}>
                            {item.cantidad}
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline-purple"
                            aria-label={`Añadir una unidad de ${item.titulo}`}
                            disabled={controlsDisabled || item.cantidad >= 99}
                            onClick={() => onUpdateQuantity(item.id, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="col-5 col-sm-2 text-end">
                        <span className="fw-bold text-purple">
                          ${Number(item.subtotal ?? item.precio * item.cantidad).toLocaleString('es-CL')}
                        </span>
                        <button
                          type="button"
                          className="btn btn-link text-danger p-0 d-block ms-auto"
                          disabled={controlsDisabled}
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Quitar ${item.titulo} del carrito`}
                        >
                          <i className="bi bi-trash3"></i> Quitar
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
                <Link to="/productos" className="btn btn-outline-purple">
                  <i className="bi bi-arrow-left me-1"></i>Seguir comprando juegos
                </Link>
              </>
            )}
          </div>

          <div className="col-12 col-lg-4">
            <div className="card border-0 shadow-sm p-4 bg-purple-light rounded-4">
              <h2 className="h5 fw-bold text-purple mb-3">Resumen de Compra</h2>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-secondary">Subtotal</span>
                <span className="fw-semibold">${Number(subtotal).toLocaleString('es-CL')}</span>
              </div>
              {discountAmount > 0 && (
                <div className="d-flex justify-content-between mb-2 text-success fw-bold">
                  <span>Descuento ({couponCode}, {discountPercent}%)</span>
                  <span>-${Number(discountAmount).toLocaleString('es-CL')}</span>
                </div>
              )}
              <div className="d-flex justify-content-between mb-2">
                <span className="text-secondary">IVA incluido (19%)</span>
                <span>${Number(includedVat).toLocaleString('es-CL')}</span>
              </div>
              <div className="d-flex justify-content-between mb-2">
                <span className="text-secondary">Envío digital</span>
                <span className="text-success fw-semibold">Gratis</span>
              </div>
              <p className="small text-muted mb-0">El IVA ya está incluido en el total y no se suma nuevamente.</p>
              <hr />
              <div className="d-flex justify-content-between mb-4 fs-5 fw-bold text-purple">
                <span>TOTAL</span>
                <span>${Number(total).toLocaleString('es-CL')}</span>
              </div>

              <DiscountCoupon
                coupon={coupon}
                onApply={onApplyCoupon}
                onClear={onClearCoupon}
                disabled={controlsDisabled || cartItems.length === 0}
              />

              <button
                type="button"
                className="btn btn-purple btn-lg w-100 fw-bold"
                disabled={cartItems.length === 0 || controlsDisabled}
                onClick={handleCheckout}
              >
                <i className="bi bi-credit-card me-2"></i>
                {paying ? 'Procesando pago...' : 'PAGAR AHORA'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
