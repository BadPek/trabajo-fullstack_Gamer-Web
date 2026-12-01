import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/atoms/Input/Input';
import { FormField } from '@/components/molecules/FormField/FormField';
import { PasswordInput } from '@/components/molecules/PasswordInput/PasswordInput';
import { loginAdmin } from '@/services/authApi';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AdminLoginPage = () => {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    const trimmedEmail = correo.trim();
    if (!trimmedEmail) {
      nextErrors.correo = 'El correo es obligatorio.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.correo = 'Ingresa un correo electrónico válido.';
    }

    if (!password) {
      nextErrors.password = 'La contraseña es obligatoria.';
    } else if (password.length < 12) {
      nextErrors.password = 'La contraseña debe tener al menos 12 caracteres.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await loginAdmin(trimmedEmail, password);
      navigate('/admin', { replace: true });
    } catch (error) {
      setSubmitError(error?.message || 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-sm-10 col-md-8 col-lg-5">
        <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4">
          <div className="text-center mb-4">
            <div className="fs-1 text-purple mb-2">
              <i className="bi bi-shield-lock"></i>
            </div>
            <h1 className="h2 text-purple fw-bold mb-1">Panel de administración</h1>
            <p className="text-secondary small">Acceso exclusivo para administradores.</p>
          </div>

          {submitError && (
            <div className="alert alert-danger" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="admin-login-email"
              label="Correo electrónico"
              required
              error={errors.correo}
              control={(
                <Input
                  type="email"
                  autoComplete="email"
                  maxLength={100}
                  value={correo}
                  onChange={(event) => setCorreo(event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            />

            <FormField
              id="admin-login-password"
              label="Contraseña"
              required
              hint="Mínimo 12 caracteres."
              error={errors.password}
              control={(
                <PasswordInput
                  minLength={12}
                  maxLength={128}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            />

            <button
              type="submit"
              className="btn btn-purple btn-lg w-100 fw-bold shadow-sm"
              disabled={submitting}
            >
              {submitting ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
