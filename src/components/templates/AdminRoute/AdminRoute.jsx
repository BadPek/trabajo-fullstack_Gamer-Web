import { Link, Navigate } from 'react-router-dom';
import { useSesion } from '@/context/SesionContext';

export const AdminRoute = ({ children }) => {
  const { usuario, cargando } = useSesion();

  if (cargando) {
    return <p className="text-muted">Cargando...</p>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (usuario.rol !== 'ADMINISTRADOR') {
    return (
      <div className="alert alert-danger" role="alert">
        No tienes permisos para ver esta página. <Link to="/" className="alert-link">Volver al inicio</Link>.
      </div>
    );
  }

  return children;
};
