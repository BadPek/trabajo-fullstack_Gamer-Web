import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button/Button';
import { Badge } from '@/components/atoms/Badge/Badge';
import { useSesion } from '@/context/SesionContext';
import { getImageUrl } from '@/utils/imageUtils';

export const ProductCard = ({ id, titulo, categoria, precio, imagen, descripcionCorta, onAddToCart }) => {
  const { usuario } = useSesion();
  const navigate = useNavigate();
  const location = useLocation();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState('');

  const handleAddClick = async () => {
    if (!usuario) {
      navigate('/login', {
        state: {
          from: `${location.pathname}${location.search}`,
          mensaje: 'Inicia sesión para usar el carrito',
        },
      });
      return;
    }

    if (usuario.rol === 'ADMINISTRADOR' || adding) return;

    setAdding(true);
    setAddError('');
    try {
      const ok = await onAddToCart({ id, titulo, categoria, precio, imagen });
      if (ok === true) {
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1800);
      }
    } catch (err) {
      setAddError(err?.message || 'No se pudo agregar al carrito.');
    } finally {
      setAdding(false);
    }
  };

  const isAdmin = usuario?.rol === 'ADMINISTRADOR';

  return (
    <div className="card h-100 card-gamer" data-testid={`product-card-${id}`}>
      <img src={getImageUrl(imagen)} className="card-img-top product-card-image" alt={titulo} />
      <div className="card-body d-flex flex-column p-3">
        <Badge variant="purple-light" className="align-self-start mb-2 fw-semibold">
          {categoria}
        </Badge>
        <h5 className="card-title fw-bold text-dark">{titulo}</h5>
        <p className="card-text text-secondary small flex-grow-1">{descripcionCorta}</p>
        <div className="d-flex justify-content-between align-items-center my-3">
          <span className="fs-5 fw-bold text-purple">${precio.toLocaleString('es-CL')}</span>
          <Badge variant="success">Disponible</Badge>
        </div>
        <div className="d-grid gap-2">
          <Link to={`/detalle/${id}`} className="btn btn-outline-purple btn-sm">
            Ver Detalle
          </Link>
          {!isAdmin && (
            <>
              <Button
                size="sm"
                variant={added ? 'success' : 'purple'}
                onClick={handleAddClick}
                disabled={adding}
              >
                {adding ? (
                  'Agregando...'
                ) : added ? (
                  <><i className="bi bi-check-circle-fill me-1"></i> ¡Añadido!</>
                ) : (
                  <><i className="bi bi-cart-plus me-1"></i> Agregar al Carrito</>
                )}
              </Button>
              {addError && (
                <p className="text-danger small mb-0" role="alert">
                  {addError}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
