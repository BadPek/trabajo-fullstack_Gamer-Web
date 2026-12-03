import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cotizar } from '@/services/carritoApi';
import { crearPedido } from '@/services/pedidoApi';
import { CartPage } from './CartPage';

vi.mock('@/services/carritoApi', () => ({
  cotizar: vi.fn(),
}));

vi.mock('@/services/pedidoApi', () => ({
  crearPedido: vi.fn(),
}));

const cartItems = [
  {
    id: 'a5000000-0000-4000-8000-000000000001',
    titulo: 'Elden Ring',
    precio: 59990,
    imagen: 'src/img/elden_ring.jpg',
    cantidad: 2,
    subtotal: 119980,
  },
];

const clientUser = { id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' };

const renderCart = (props = {}) => render(
  <MemoryRouter>
    <CartPage
      cartItems={cartItems}
      coupon={null}
      subtotal={119980}
      discountAmount={0}
      includedVat={19156}
      total={119980}
      version={4}
      loading={false}
      busy={false}
      error=""
      currentUser={clientUser}
      onApplyCoupon={vi.fn().mockResolvedValue(true)}
      onClearCart={vi.fn().mockResolvedValue(true)}
      onClearCoupon={vi.fn().mockResolvedValue(true)}
      onRemoveItem={vi.fn().mockResolvedValue(true)}
      onUpdateQuantity={vi.fn().mockResolvedValue(true)}
      onReloadCart={vi.fn().mockResolvedValue(undefined)}
      {...props}
    />
  </MemoryRouter>
);

describe('CartPage', () => {
  beforeEach(() => {
    cotizar.mockResolvedValue({ cartVersion: 4, priceQuoteToken: 'quote-tok-1' });
    crearPedido.mockResolvedValue({
      id: '1f9450b2-b12e-4860-b50a-dd3797728232',
      estado: 'CREADO',
      total: 107982,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra los totales recibidos del servidor sin recalcularlos en el cliente', () => {
    renderCart({
      coupon: { code: 'GAMER10', discountPercent: 10 },
      subtotal: 119980,
      discountAmount: 11998,
      includedVat: 17240,
      total: 107982,
    });

    expect(within(screen.getByText('Subtotal').parentElement).getByText('$119.980')).toBeInTheDocument();
    expect(within(screen.getByText('IVA incluido (19%)').parentElement).getByText('$17.240')).toBeInTheDocument();
    expect(within(screen.getByText('TOTAL').parentElement).getByText('$107.982')).toBeInTheDocument();
    expect(screen.getByText('Elden Ring')).toBeInTheDocument();
  });

  it('envía acciones de cambiar cantidad y quitar producto al backend', async () => {
    const user = userEvent.setup();
    const onUpdateQuantity = vi.fn().mockResolvedValue(true);
    const onRemoveItem = vi.fn().mockResolvedValue(true);
    renderCart({ onUpdateQuantity, onRemoveItem });

    await user.click(screen.getByRole('button', { name: 'Añadir una unidad de Elden Ring' }));
    await user.click(screen.getByRole('button', { name: 'Quitar Elden Ring del carrito' }));

    expect(onUpdateQuantity).toHaveBeenCalledWith('a5000000-0000-4000-8000-000000000001', 1);
    expect(onRemoveItem).toHaveBeenCalledWith('a5000000-0000-4000-8000-000000000001');
  });

  it('muestra el mensaje 404 cuando el cupón es inválido', async () => {
    const user = userEvent.setup();
    const err404 = new Error('El cupón no existe o está inactivo.');
    err404.status = 404;
    const onApplyCoupon = vi.fn().mockRejectedValue(err404);

    renderCart({ onApplyCoupon });

    await user.type(screen.getByLabelText('Código de cupón'), 'NOEXISTE');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(await screen.findByText('El cupón no existe o está inactivo.')).toBeInTheDocument();
  });

  it('procesa el pago con cotizar() + crearPedido(), muestra confirmación con link a /mis-pedidos y recarga carrito', async () => {
    const user = userEvent.setup();
    const onReloadCart = vi.fn().mockResolvedValue(undefined);
    renderCart({ onReloadCart });

    await user.click(screen.getByRole('button', { name: /PAGAR AHORA/i }));

    expect(cotizar).toHaveBeenCalledTimes(1);
    expect(crearPedido).toHaveBeenCalledWith(
      { cartVersion: 4, priceQuoteToken: 'quote-tok-1' },
      expect.stringMatching(/^[0-9a-f-]{36}$/i)
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Pedido registrado: N° 1f9450b2 por $107.982 (estado CREADO)'
    );
    expect(screen.getByRole('link', { name: 'Ver mis pedidos' })).toHaveAttribute('href', '/mis-pedidos');
    expect(onReloadCart).toHaveBeenCalledTimes(1);
  });

  it('muestra el error del backend al fallar el pago, recarga el carrito y reutiliza la misma Idempotency-Key al reintentar', async () => {
    const user = userEvent.setup();
    const onReloadCart = vi.fn().mockResolvedValue(undefined);
    crearPedido
      .mockRejectedValueOnce(new Error('La cotización expiró o el precio cambió.'))
      .mockResolvedValueOnce({
        id: 'abcd1234-0000-4000-8000-000000000000',
        estado: 'CREADO',
        total: 119980,
      });

    renderCart({ onReloadCart });

    await user.click(screen.getByRole('button', { name: /PAGAR AHORA/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('La cotización expiró o el precio cambió.');
    expect(onReloadCart).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /PAGAR AHORA/i }));
    expect(await screen.findByRole('status')).toHaveTextContent('Pedido registrado: N° abcd1234');

    const firstKey = crearPedido.mock.calls[0][1];
    const secondKey = crearPedido.mock.calls[1][1];
    expect(firstKey).toBe(secondKey);
  });

  it('muestra aviso y link al Panel cuando entra un ADMINISTRADOR', () => {
    renderCart({ currentUser: { nombre: null, correo: 'admin-test@duoc.cl', rol: 'ADMINISTRADOR' } });

    expect(screen.getByRole('status')).toHaveTextContent('El administrador no usa el carrito');
    expect(screen.getByRole('link', { name: /Panel/i })).toHaveAttribute('href', '/admin');
    expect(screen.queryByRole('button', { name: /PAGAR AHORA/i })).not.toBeInTheDocument();
  });
});
