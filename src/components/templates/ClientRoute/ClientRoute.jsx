import { Link, Navigate } from 'react-router-dom';
import { useSesion } from '@/context/SesionContext';

export const ClientRoute = ({ children }) => {
  const { usuario, cargando } = useSesion();

  if (cargando) {
    return <p className="text-muted">Cargando...</p>;
  }

  if (!usuario) {
    return (
      <Navigate
        to="/login"
        state={{ from: '/mis-pedidos', mensaje: 'Inicia sesión para ver tus pedidos' }}
        replace
      />
    );
  }

  if (usuario.rol !== 'CLIENTE') {
    return (
      <div className="alert alert-info rounded-4 p-4" role="status">
        Esta sección es solo para cuentas de cliente.{' '}
        <Link to="/admin" className="alert-link fw-bold">Ir al Panel</Link>.
      </div>
    );
  }

  return children;
};
