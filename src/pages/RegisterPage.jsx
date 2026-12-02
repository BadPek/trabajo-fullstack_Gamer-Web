import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getEmailSuggestions, isAllowedEmail } from '@/utils/emailUtils';
import { cleanRut, validateRut } from '@/utils/rutUtils';
import { Input } from '@/components/atoms/Input/Input';
import { FormField } from '@/components/molecules/FormField/FormField';
import { PasswordInput } from '@/components/molecules/PasswordInput/PasswordInput';
import { useSesion } from '@/context/SesionContext';

const initialForm = {
  rut: '',
  nombre: '',
  apellido: '',
  correo: '',
  pass: '',
  region: '',
  comuna: '',
  direccion: '',
};

const comunasPorRegion = {
  metropolitana: ['Santiago Centro', 'Providencia', 'Las Condes', 'Maipú', 'Puente Alto', 'Ñuñoa'],
  valparaiso: ['Viña del Mar', 'Valparaíso', 'Quilpué', 'Villa Alemana', 'Concón'],
  biobio: ['Concepción', 'Talcahuano', 'San Pedro de la Paz', 'Chiguayante', 'Los Ángeles'],
};

const FIELD_MAP = {
  apellidos: 'apellido',
  password: 'pass',
};

export const RegisterPage = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { registrar } = useSesion();
  const navigate = useNavigate();

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value, ...(field === 'region' ? { comuna: '' } : {}) }));
    setErrors((current) => ({
      ...current,
      [field]: '',
      ...(field === 'region' ? { comuna: '' } : {}),
    }));
    setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    const rut = cleanRut(form.rut);
    const nombre = form.nombre.trim();
    const apellido = form.apellido.trim();
    const correo = form.correo.trim();
    const direccion = form.direccion.trim();

    if (!rut) nextErrors.rut = 'El RUT es obligatorio.';
    else if (!validateRut(rut)) nextErrors.rut = 'RUT inválido. Verifica el dígito verificador (Ej: 19011022-2).';

    if (!nombre) nextErrors.nombre = 'El nombre es obligatorio.';
    else if (nombre.length > 50) nextErrors.nombre = 'Máximo 50 caracteres.';

    if (!apellido) nextErrors.apellido = 'Los apellidos son obligatorios.';
    else if (apellido.length > 100) nextErrors.apellido = 'Máximo 100 caracteres.';

    if (!correo) nextErrors.correo = 'El correo es obligatorio.';
    else if (correo.length > 100) nextErrors.correo = 'Máximo 100 caracteres.';
    else if (!isAllowedEmail(correo)) nextErrors.correo = 'Solo se permiten correos @duoc.cl, @profesor.duoc.cl o @gmail.com.';

    if (!form.pass) nextErrors.pass = 'La contraseña es obligatoria.';
    else if (form.pass.length < 12 || form.pass.length > 128) nextErrors.pass = 'Debe tener entre 12 y 128 caracteres.';

    if (!form.region) nextErrors.region = 'La región es obligatoria.';
    if (!form.comuna) nextErrors.comuna = 'La comuna es obligatoria.';

    if (!direccion) nextErrors.direccion = 'La dirección es obligatoria.';
    else if (direccion.length > 300) nextErrors.direccion = 'Máximo 300 caracteres.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await registrar({
        rut,
        nombre,
        apellidos: apellido,
        correo,
        password: form.pass,
        region: form.region,
        comuna: form.comuna,
        direccion,
      });
      navigate('/', { replace: true });
    } catch (error) {
      if (error?.status === 400 && Array.isArray(error.fieldErrors) && error.fieldErrors.length > 0) {
        const mapped = {};
        error.fieldErrors.forEach((item) => {
          if (item?.field && item?.message) {
            const targetKey = FIELD_MAP[item.field] || item.field;
            mapped[targetKey] = item.message;
          }
        });
        setErrors(mapped);
      } else {
        setSubmitError(error?.message || 'No se pudo completar el registro.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-12 col-md-10 col-lg-8">
        <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4">
          <div className="text-center mb-4">
            <div className="fs-1 text-purple mb-2"><i className="bi bi-person-badge"></i></div>
            <h1 className="h2 text-purple fw-bold mb-1">Registro de Nuevo Usuario</h1>
            <p className="text-secondary small">Crea tu cuenta para comprar en GamerZone.</p>
          </div>

          {submitError && (
            <div className="alert alert-danger" role="alert">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormField
              id="register-rut"
              label="RUT"
              required
              error={errors.rut}
              hint="Con o sin puntos y guion. Validación Módulo 11."
              control={(
                <Input
                  type="text"
                  placeholder="Ej: 19011022-2 o 19.011.022-2"
                  maxLength={12}
                  value={form.rut}
                  onChange={(event) => updateField('rut', event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            />

            <div className="row g-3 mb-3">
              <div className="col-12 col-md-6">
                <FormField
                  id="register-name"
                  label="Nombre"
                  required
                  error={errors.nombre}
                  className=""
                  control={(
                    <Input
                      maxLength={50}
                      value={form.nombre}
                      onChange={(event) => updateField('nombre', event.target.value)}
                      disabled={submitting}
                      required
                    />
                  )}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormField
                  id="register-surname"
                  label="Apellidos"
                  required
                  error={errors.apellido}
                  className=""
                  control={(
                    <Input
                      maxLength={100}
                      value={form.apellido}
                      onChange={(event) => updateField('apellido', event.target.value)}
                      disabled={submitting}
                      required
                    />
                  )}
                />
              </div>
            </div>

            <FormField
              id="register-email"
              label="Correo electrónico"
              required
              error={errors.correo}
              hint="Dominios permitidos: @duoc.cl, @profesor.duoc.cl y @gmail.com"
              control={(
                <Input
                  type="email"
                  list="register-email-suggestions"
                  autoComplete="email"
                  maxLength={100}
                  placeholder="nombre@duoc.cl o @gmail.com"
                  value={form.correo}
                  onChange={(event) => updateField('correo', event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            >
              <datalist id="register-email-suggestions">
                {getEmailSuggestions(form.correo).map((suggestion) => <option value={suggestion} key={suggestion} />)}
              </datalist>
            </FormField>

            <FormField
              id="register-password"
              label="Contraseña"
              required
              hint="Entre 12 y 128 caracteres."
              error={errors.pass}
              control={(
                <PasswordInput
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  value={form.pass}
                  onChange={(event) => updateField('pass', event.target.value)}
                  disabled={submitting}
                  required
                />
              )}
            />

            <div className="row g-3 mb-3">
              <div className="col-12 col-md-6">
                <FormField
                  id="register-region"
                  label="Región"
                  required
                  error={errors.region}
                  className=""
                  control={(
                    <Input
                      as="select"
                      value={form.region}
                      onChange={(event) => updateField('region', event.target.value)}
                      disabled={submitting}
                    >
                      <option value="">Selecciona una región</option>
                      <option value="metropolitana">Región Metropolitana</option>
                      <option value="valparaiso">Región de Valparaíso</option>
                      <option value="biobio">Región del Biobío</option>
                    </Input>
                  )}
                />
              </div>
              <div className="col-12 col-md-6">
                <FormField
                  id="register-commune"
                  label="Comuna"
                  required
                  error={errors.comuna}
                  className=""
                  control={(
                    <Input
                      as="select"
                      value={form.comuna}
                      onChange={(event) => updateField('comuna', event.target.value)}
                      disabled={!form.region || submitting}
                    >
                      <option value="">{form.region ? 'Selecciona una comuna' : 'Primero elige una región'}</option>
                      {(comunasPorRegion[form.region] || []).map((comuna) => <option value={comuna} key={comuna}>{comuna}</option>)}
                    </Input>
                  )}
                />
              </div>
            </div>

            <FormField
              id="register-address"
              label="Dirección de despacho"
              required
              className="mb-4"
              error={errors.direccion}
              control={(
                <Input
                  maxLength={300}
                  placeholder="Ej: Av. Providencia 1234, Depto 402"
                  value={form.direccion}
                  onChange={(event) => updateField('direccion', event.target.value)}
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
              <i className="bi bi-check-circle me-1"></i>
              {submitting ? 'Creando cuenta...' : 'Crear mi cuenta'}
            </button>
            <div className="text-center small">
              <span className="text-muted">¿Ya tienes cuenta? </span>
              <Link to="/login" className="text-purple fw-bold text-decoration-none">Inicia sesión</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
