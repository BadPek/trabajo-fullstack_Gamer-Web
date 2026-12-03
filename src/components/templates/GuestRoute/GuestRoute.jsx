import { Navigate, useLocation } from 'react-router-dom';
import { useSesion } from '@/context/SesionContext';

export const GuestRoute = ({ children }) => {
  const { usuario, cargando } = useSesion();
  const location = useLocation();

  if (cargando) {
    return <p className="text-muted">Cargando...</p>;
  }

  if (usuario) {
    const fromPath = typeof location.state?.from === 'string' && location.state.from.startsWith('/')
      ? location.state.from
      : '/';
    const destination = usuario.rol === 'ADMINISTRADOR' ? '/admin' : fromPath;
    return <Navigate to={destination} replace />;
  }

  return children;
};
