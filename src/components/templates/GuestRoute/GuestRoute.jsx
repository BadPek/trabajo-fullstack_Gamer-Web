import { Navigate } from 'react-router-dom';
import { useSesion } from '@/context/SesionContext';

export const GuestRoute = ({ children }) => {
  const { usuario, cargando } = useSesion();

  if (cargando) {
    return <p className="text-muted">Cargando...</p>;
  }

  if (usuario) {
    const destination = usuario.rol === 'ADMINISTRADOR' ? '/admin' : '/';
    return <Navigate to={destination} replace />;
  }

  return children;
};
