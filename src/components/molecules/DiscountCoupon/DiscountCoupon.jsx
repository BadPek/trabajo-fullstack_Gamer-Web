import { useEffect, useState } from 'react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { FormField } from '@/components/molecules/FormField/FormField';

export const DiscountCoupon = ({ coupon = null, onApply, onClear, disabled = false }) => {
  const couponCode = typeof coupon === 'string' ? coupon : (coupon?.code || '');
  const discountPercent = typeof coupon === 'object' && coupon?.discountPercent
    ? coupon.discountPercent
    : 10;

  const [code, setCode] = useState(couponCode);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setCode(couponCode);
  }, [couponCode]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Ingresa un código de cupón.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const result = await onApply(trimmed);
      if (result === false) {
        setError('El cupón no existe o está inactivo.');
      }
    } catch (err) {
      setError(err?.message || 'No se pudo aplicar el cupón.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClear = async () => {
    setSubmitting(true);
    setError('');
    try {
      await onClear();
      setCode('');
    } catch (err) {
      setError(err?.message || 'No se pudo quitar el cupón.');
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = disabled || submitting;

  return (
    <form onSubmit={handleSubmit} className="mb-3">
      <FormField
        id="cart-coupon"
        label="Código de cupón"
        className=""
        labelClassName="visually-hidden"
        error={error}
        control={(
          <Input
            type="text"
            placeholder="Cupón (Ej: GAMER10)"
            value={code}
            disabled={isDisabled}
            onChange={(event) => {
              setCode(event.target.value);
              setError('');
            }}
          />
        )}
        append={<Button type="submit" disabled={isDisabled}>{submitting ? '...' : 'Aplicar'}</Button>}
      />
      {couponCode && (
        <>
          <div className="mt-2">
            <Button
              type="button"
              variant="link"
              className="text-danger px-0"
              onClick={handleClear}
              disabled={isDisabled}
            >
              Quitar cupón
            </Button>
          </div>
          <Badge variant="success" className="mt-2">
            Cupón {couponCode} aplicado: {discountPercent}% de descuento
          </Badge>
        </>
      )}
    </form>
  );
};
