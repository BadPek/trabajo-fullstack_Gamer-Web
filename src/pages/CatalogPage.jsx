import { useEffect, useState } from 'react';
import { Badge } from '@/components/atoms/Badge/Badge';
import { ProductGrid } from '@/components/organisms/ProductGrid/ProductGrid';
import { listarJuegos } from '@/services/catalogoApi';

export const CatalogPage = ({ onAddToCart }) => {
  const [juegos, setJuegos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    listarJuegos()
      .then((data) => {
        if (!cancelled) {
          setJuegos(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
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
    <>
      <section className="bg-purple-light p-4 rounded-4 mb-4 border border-purple">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h1 className="text-purple fw-bold mb-1">Nuestros Juegos</h1>
            <p className="text-muted mb-0">Catálogo completo de títulos físicos y digitales disponibles para despacho.</p>
          </div>
          {!loading && !error && (
            <Badge variant="purple" className="px-3 py-2 fs-6">
              {juegos.length} Juegos Disponibles
            </Badge>
          )}
        </div>
      </section>

      {loading ? (
        <p className="text-muted">Cargando...</p>
      ) : error ? (
        <div className="alert alert-danger" role="alert">
          No se pudo cargar el catálogo. Intenta más tarde.
        </div>
      ) : (
        <ProductGrid products={juegos} onAddToCart={onAddToCart} />
      )}
    </>
  );
};