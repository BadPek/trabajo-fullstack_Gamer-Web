import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/atoms/Badge/Badge';
import { misPedidos } from '@/services/pedidoApi';

const formatearFechaPedido = (isoString) => {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const MyOrdersPage = () => {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    misPedidos(20)
      .then((data) => {
        if (!cancelled) {
          setPedidos(Array.isArray(data?.content) ? data.content : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'No se pudieron cargar tus pedidos.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h1 className="text-purple fw-bold mb-0">
          <i className="bi bi-receipt me-2"></i>Mis Pedidos
        </h1>
        <Link to="/productos" className="btn btn-outline-purple btn-sm">
          Ir al catálogo
        </Link>
      </div>

      {loading ? (
        <p className="text-muted">Cargando...</p>
      ) : error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : pedidos.length === 0 ? (
        <div className="alert alert-info rounded-4 p-4 text-center">
          Aún no tienes pedidos registrados.{' '}
          <Link to="/productos" className="fw-bold">Explora el catálogo</Link>.
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {pedidos.map((pedido) => {
            const shortId = String(pedido.id || '').slice(0, 8);
            const items = Array.isArray(pedido.items) ? pedido.items : [];
            return (
              <article key={pedido.id} className="card border-0 shadow-sm rounded-4 p-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom">
                  <div>
                    <h2 className="h5 fw-bold text-purple mb-1">Pedido N° {shortId}</h2>
                    <p className="small text-muted mb-0">{formatearFechaPedido(pedido.creadoEn)}</p>
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <Badge variant="success">{pedido.estado}</Badge>
                    <span className="fs-5 fw-bold text-purple">
                      ${Number(pedido.total || 0).toLocaleString('es-CL')}
                    </span>
                  </div>
                </div>

                <ul className="list-unstyled mb-0">
                  {items.map((item, idx) => (
                    <li
                      key={`${pedido.id}-${item.productoId || idx}`}
                      className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2 border-bottom border-light"
                    >
                      <div>
                        <span className="fw-semibold text-dark">{item.nombreProducto}</span>
                        <span className="text-muted small ms-2">
                          x{item.cantidad} (${Number(item.precioUnitario || 0).toLocaleString('es-CL')} c/u)
                        </span>
                      </div>
                      <span className="fw-semibold text-purple">
                        ${Number(item.subtotal || 0).toLocaleString('es-CL')}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
