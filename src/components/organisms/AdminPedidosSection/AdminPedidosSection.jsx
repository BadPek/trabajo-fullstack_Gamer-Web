import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { listarPedidos, obtenerPedido } from '@/services/adminPedidoApi';
import {
  fechaLocalAFinIso,
  fechaLocalAInicioIso,
  formatearFechaHora,
  formatearMonedaClp,
} from '@/utils/adminFormatUtils';

const PAGE_SIZE = 20;

const calcularResumenItems = (items) => {
  const safeItems = Array.isArray(items) ? items : [];
  const totalUnidades = safeItems.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);
  const subtotalItems = safeItems.reduce((acc, item) => acc + Number(item.subtotal || 0), 0);
  return {
    cantidadJuegos: safeItems.length,
    totalUnidades,
    subtotalItems,
  };
};

export const AdminPedidosSection = () => {
  const navigate = useNavigate();
  const [pageData, setPageData] = useState({
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(0);
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({ from: '', to: '' });
  const [searchId, setSearchId] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const cargarPedidos = useCallback(async (targetPage = page, filters = appliedFilters) => {
    setLoadingList(true);
    setErrorMessage('');
    try {
      const data = await listarPedidos({
        page: targetPage,
        size: PAGE_SIZE,
        from: fechaLocalAInicioIso(filters.from),
        to: fechaLocalAFinIso(filters.to),
      });
      setPageData(data);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudieron cargar los pedidos.');
    } finally {
      setLoadingList(false);
    }
  }, [appliedFilters, navigate, page]);

  useEffect(() => {
    cargarPedidos(page, appliedFilters);
  }, [cargarPedidos, page, appliedFilters]);

  const handleApplyFilters = (event) => {
    event.preventDefault();
    if (fromInput && toInput && fromInput > toInput) {
      setErrorMessage("La fecha 'Desde' debe ser anterior o igual a 'Hasta'.");
      return;
    }
    setErrorMessage('');
    setPage(0);
    setAppliedFilters({ from: fromInput, to: toInput });
  };

  const handleClearFilters = () => {
    setErrorMessage('');
    setFromInput('');
    setToInput('');
    setPage(0);
    setAppliedFilters({ from: '', to: '' });
  };

  const handleOpenDetail = async (id) => {
    const cleanId = String(id || '').trim();
    if (!cleanId) {
      setErrorMessage('Ingresa un ID de pedido para buscar.');
      return;
    }
    setLoadingDetail(true);
    setErrorMessage('');
    setCopiedId(false);
    try {
      const detail = await obtenerPedido(cleanId);
      setSelectedOrder(detail);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      if (error?.status === 404) {
        setErrorMessage(`No se encontró ningún pedido con el ID "${cleanId}".`);
      } else {
        setErrorMessage(error?.message || 'No se pudo cargar el detalle del pedido.');
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSearchById = async (event) => {
    event.preventDefault();
    await handleOpenDetail(searchId);
  };

  const handleCopyOrderId = async (id) => {
    try {
      await navigator.clipboard?.writeText(id);
      setCopiedId(true);
    } catch {
      setCopiedId(false);
    }
  };

  const pedidos = pageData.content;
  const montoPagina = pedidos.reduce((acc, p) => acc + Number(p.total || 0), 0);
  const unidadesPagina = pedidos.reduce(
    (acc, p) => acc + calcularResumenItems(p.items).totalUnidades,
    0
  );

  const selectedItems = Array.isArray(selectedOrder?.items) ? selectedOrder.items : [];
  const selectedSummary = calcularResumenItems(selectedItems);
  const selectedDiscount = selectedOrder
    ? Math.max(0, selectedSummary.subtotalItems - Number(selectedOrder.total || 0))
    : 0;

  return (
    <>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 h-100">
            <span className="text-muted small">Pedidos encontrados</span>
            <span className="fs-4 fw-bold text-purple">{pageData.totalElements}</span>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 h-100">
            <span className="text-muted small">Monto en página actual</span>
            <span className="fs-4 fw-bold text-purple">{formatearMonedaClp(montoPagina)}</span>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 h-100">
            <span className="text-muted small">Unidades en página actual</span>
            <span className="fs-4 fw-bold text-purple">{unidadesPagina}</span>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4">
        <div className="row g-3 align-items-end">
          <form className="col-lg-7" onSubmit={handleApplyFilters}>
            <div className="row g-2 align-items-end">
              <div className="col-sm-4">
                <label htmlFor="pedidos-desde" className="form-label small fw-semibold mb-1">
                  Desde
                </label>
                <input
                  id="pedidos-desde"
                  type="date"
                  className="form-control form-control-sm"
                  value={fromInput}
                  onChange={(e) => setFromInput(e.target.value)}
                />
              </div>
              <div className="col-sm-4">
                <label htmlFor="pedidos-hasta" className="form-label small fw-semibold mb-1">
                  Hasta
                </label>
                <input
                  id="pedidos-hasta"
                  type="date"
                  className="form-control form-control-sm"
                  value={toInput}
                  onChange={(e) => setToInput(e.target.value)}
                />
              </div>
              <div className="col-sm-4 d-flex gap-2">
                <Button type="submit" variant="purple" size="sm">
                  Filtrar
                </Button>
                <Button
                  type="button"
                  variant="outline-purple"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  Limpiar
                </Button>
              </div>
            </div>
          </form>

          <form className="col-lg-5" onSubmit={handleSearchById}>
            <label htmlFor="pedidos-buscar-id" className="form-label small fw-semibold mb-1">
              Buscar por ID exacto
            </label>
            <div className="d-flex gap-2">
              <input
                id="pedidos-buscar-id"
                type="text"
                className="form-control form-control-sm"
                placeholder="UUID del pedido..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
              />
              <Button type="submit" variant="outline-purple" size="sm" disabled={loadingDetail}>
                Buscar ID
              </Button>
              <Button
                type="button"
                variant="outline-purple"
                size="sm"
                onClick={() => cargarPedidos(page, appliedFilters)}
                disabled={loadingList}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>Actualizar
              </Button>
            </div>
          </form>
        </div>
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {loadingDetail && <p className="text-muted">Cargando detalle...</p>}

      {loadingList ? (
        <p className="text-muted">Cargando...</p>
      ) : (
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">N° Pedido</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Ítems</th>
                  <th scope="col">Total</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-4">
                      No hay pedidos registrados para los criterios seleccionados.
                    </td>
                  </tr>
                ) : pedidos.map((pedido) => {
                  const shortId = String(pedido.id || '').slice(0, 8);
                  const { cantidadJuegos, totalUnidades, subtotalItems } = calcularResumenItems(pedido.items);
                  const tuvoDescuento = subtotalItems > Number(pedido.total || 0);

                  return (
                    <tr key={pedido.id}>
                      <td>
                        <span className="font-monospace fw-semibold text-purple" title={pedido.id}>
                          #{shortId}
                        </span>
                      </td>
                      <td className="small">{formatearFechaHora(pedido.creadoEn)}</td>
                      <td className="small">
                        {cantidadJuegos} {cantidadJuegos === 1 ? 'juego' : 'juegos'} ({totalUnidades} u.)
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-semibold">{formatearMonedaClp(pedido.total)}</span>
                          {tuvoDescuento && <Badge variant="warning">Con cupón</Badge>}
                        </div>
                      </td>
                      <td>
                        <Badge variant="success">{pedido.estado}</Badge>
                      </td>
                      <td className="text-end">
                        <Button
                          variant="outline-purple"
                          size="sm"
                          onClick={() => handleOpenDetail(pedido.id)}
                        >
                          Ver detalle
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pageData.totalElements > 0 && (
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 px-3 py-2 border-top bg-light">
              <span className="small text-muted">
                Página {pageData.page + 1} de {Math.max(1, pageData.totalPages)} ({pageData.totalElements} pedidos)
              </span>
              <div className="d-flex gap-2">
                <Button
                  variant="outline-purple"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={pageData.page <= 0 || loadingList}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline-purple"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={pageData.page + 1 >= pageData.totalPages || loadingList}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedOrder && (
        <div className="admin-modal-backdrop">
          <div
            className="admin-modal admin-modal-lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-order-detail-title"
          >
            <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
              <div>
                <h2 id="admin-order-detail-title" className="h5 text-purple fw-bold mb-1">
                  Detalle del pedido #{String(selectedOrder.id || '').slice(0, 8)}
                </h2>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <code className="small text-muted">{selectedOrder.id}</code>
                  <Button
                    variant="outline-purple"
                    size="sm"
                    onClick={() => handleCopyOrderId(selectedOrder.id)}
                  >
                    {copiedId ? 'Copiado' : 'Copiar ID'}
                  </Button>
                </div>
              </div>
              <Badge variant="success">{selectedOrder.estado}</Badge>
            </div>

            <div className="d-flex gap-4 flex-wrap small text-muted mb-3 pb-2 border-bottom">
              <span><strong>Fecha:</strong> {formatearFechaHora(selectedOrder.creadoEn)}</span>
              <span><strong>Moneda:</strong> {selectedOrder.moneda || 'CLP'}</span>
            </div>

            <h3 className="h6 fw-bold mb-2">Productos comprados (snapshots)</h3>
            <div className="table-responsive mb-3">
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col" className="text-center">Cant.</th>
                    <th scope="col" className="text-end">Precio unit.</th>
                    <th scope="col" className="text-end">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedItems.map((item, idx) => (
                    <tr key={`${selectedOrder.id}-${item.productoId || idx}`}>
                      <td className="fw-semibold">{item.nombreProducto}</td>
                      <td className="text-center">{item.cantidad}</td>
                      <td className="text-end">{formatearMonedaClp(item.precioUnitario)}</td>
                      <td className="text-end fw-semibold">{formatearMonedaClp(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-light rounded-3 p-3 mb-4">
              <div className="d-flex justify-content-between small text-muted mb-1">
                <span>Subtotal productos</span>
                <span>{formatearMonedaClp(selectedSummary.subtotalItems)}</span>
              </div>
              {selectedDiscount > 0 && (
                <div className="d-flex justify-content-between small text-success mb-1">
                  <span>Descuento aplicado (cupón)</span>
                  <span>-{formatearMonedaClp(selectedDiscount)}</span>
                </div>
              )}
              <div className="d-flex justify-content-between fw-bold text-purple fs-5 pt-2 border-top">
                <span>Total</span>
                <span>{formatearMonedaClp(selectedOrder.total)}</span>
              </div>
            </div>

            <div className="d-flex justify-content-end">
              <Button variant="purple" size="sm" onClick={() => setSelectedOrder(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
