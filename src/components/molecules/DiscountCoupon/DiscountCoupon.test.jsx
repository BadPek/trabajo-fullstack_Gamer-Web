import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiscountCoupon } from './DiscountCoupon';

describe('DiscountCoupon', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('informa si se intenta aplicar un cupón vacío', async () => {
    const user = userEvent.setup();
    render(<DiscountCoupon onApply={vi.fn()} onClear={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(screen.getByText('Ingresa un código de cupón.')).toBeInTheDocument();
  });

  it('muestra el mensaje del backend (404) cuando el cupón no es aceptado', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn().mockRejectedValue(new Error('El cupón no existe o está inactivo.'));
    render(<DiscountCoupon onApply={onApply} onClear={vi.fn()} />);

    await user.type(screen.getByLabelText('Código de cupón'), 'MALO');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(await screen.findByText('El cupón no existe o está inactivo.')).toBeInTheDocument();
  });

  it('aplica un cupón válido de forma asíncrona', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn().mockResolvedValue(true);
    render(<DiscountCoupon onApply={onApply} onClear={vi.fn()} />);

    await user.type(screen.getByLabelText('Código de cupón'), 'GAMER10');
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onApply).toHaveBeenCalledWith('GAMER10');
  });

  it('permite quitar el cupón aplicado', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn().mockResolvedValue(true);
    const props = { coupon: { code: 'GAMER10', discountPercent: 10 }, onApply: vi.fn(), onClear };
    const { rerender } = render(<DiscountCoupon {...props} />);

    expect(screen.getByText('Cupón GAMER10 aplicado: 10% de descuento')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quitar cupón' }));

    expect(onClear).toHaveBeenCalledOnce();
    rerender(<DiscountCoupon {...props} coupon={null} />);
    expect(screen.queryByText(/Cupón GAMER10 aplicado/)).not.toBeInTheDocument();
  });
});
