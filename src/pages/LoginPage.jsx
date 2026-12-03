import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getEmailSuggestions, isAllowedEmail } from '@/utils/emailUtils';
import { Input } from '@/components/atoms/Input/Input';
import { FormField } from '@/components/molecules/FormField/FormField';
import { PasswordInput } from '@/components/molecules/PasswordInput/PasswordInput';
import { useSesion } from '@/context/SesionContext';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectMessage = location.state?.mensaje || '';
  const fromPath = typeof location.state?.from === 'string' && location.state.from.startsWith('/')
    ? location.state.from
    : '/';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) nextErrors.email = 'El correo es obligatorio.';
    else if (trimmedEmail.length > 100) nextErrors.email = 'El correo no puede superar los 100 caracteres.';
    else if (!isAllowedEmail(trimmedEmail)) nextErrors.email = 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';

    if (!password) nextErrors.password = 'La contraseña es obligatoria.';
    else if (password.length < 12 || password.length > 128) nextErrors.password = 'Debe tener entre 12 y 128 caracteres.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await login(trimmedEmail, password);
      const destination = result?.user?.rol === 'ADMINISTRADOR' ? '/admin' : fromPath;
      navigate(destination, { replace: true });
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
            <div className="fs-1 text-purple mb-2"><i className="bi bi-person-lock"></i></div>
            <h1 className="h2 text-purple fw-bold mb-1">Iniciar sesión</h1>
            <p className="text-secondary small">Ingresa tus credenciales para acceder a tu cuenta.</p>
          </div>

          {redirectMessage && (
            <div className="alert alert-info" role="status">
              {redirectMessage}
            </div>
          )}

          {submitError && (
            <div className="alert alert-danger" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="login-email"
              label="Correo electrónico"
              required
              error={errors.email}
              hint="Dominios permitidos: @duoc.cl, @profesor.duoc.cl y @gmail.com"
              control={(
                <Input
                  type="email"
                  list="login-email-suggestions"
                  autoComplete="email"
                  maxLength={100}
                  placeholder="nombre@duoc.cl o @gmail.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            >
              <datalist id="login-email-suggestions">
                {getEmailSuggestions(email).map((suggestion) => <option value={suggestion} key={suggestion} />)}
              </datalist>
            </FormField>

            <FormField
              id="login-password"
              label="Contraseña"
              required
              hint="Entre 12 y 128 caracteres."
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
              className="btn btn-purple btn-lg w-100 fw-bold shadow-sm mb-3"
              disabled={submitting}
            >
              <i className="bi bi-box-arrow-in-right me-1"></i>
              {submitting ? 'Ingresando...' : 'Ingresar'}
            </button>
            <div className="text-center small">
              <span className="text-muted">¿No tienes una cuenta? </span>
              <Link to="/registro" className="text-purple fw-bold text-decoration-none">Regístrate aquí</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
