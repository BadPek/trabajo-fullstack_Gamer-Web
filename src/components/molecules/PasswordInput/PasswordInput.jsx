import { useState } from 'react';
import { Input } from '@/components/atoms/Input/Input';

export const PasswordInput = ({ isInvalid = false, disabled = false, ...props }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`input-group ${isInvalid ? 'is-invalid' : ''}`.trim()}>
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        isInvalid={isInvalid}
        disabled={disabled}
      />
      <button
        type="button"
        className="btn btn-outline-secondary"
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        onClick={() => setVisible((prev) => !prev)}
        disabled={disabled}
      >
        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true"></i>
      </button>
    </div>
  );
};
