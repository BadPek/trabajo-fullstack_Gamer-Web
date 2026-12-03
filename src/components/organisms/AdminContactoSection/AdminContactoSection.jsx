import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import {
  actualizarEstadoMensaje,
  eliminarMensaje,
  listarMensajes,
  obtenerMensaje,
} from '@/services/adminContactoApi';
import {
  fechaLocalAFinIso,
  fechaLocalAInicioIso,
  formatearFechaHora,
} from '@/utils/adminFormatUtils';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'RECIBIDO', label: 'Recibidos' },
  { value: 'LEIDO', label: 'Leídos' },
  { value: 'CERRADO', label: 'Cerrados' },
];

const STATUS_BADGES = {
  RECIBIDO: { variant: 'warning', label: 'Recibido' },
  LEIDO: { variant: 'info', label: 'Leído' },
  CERRADO: { variant: 'secondary', label: 'Cerrado' },
};

const getStatusBadge = (estado) => STATUS_BADGES[estado] || {
  variant: 'purple-light',
  label: estado || 'Desconocido',
};

const buildMailtoHref = (correo, asunto) => {
  const subject = encodeURIComponent(`Re: ${asunto || 'Consulta GamerZone'}`);
  return `mailto:${correo}?subject=${subject}`;
};

export const AdminContactoSection = () => {
  const navigate = useNavigate();
  const [pageData, setPageData] = useState({
    content: [],
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [fromInput, setFromInput] = useState('');
  const [toInput, setToInput] = useState('');
  const [appliedDates, setAppliedDates] = useState({ from: '', to: '' });
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const cargarMensajes = useCallback(async (
    targetPage = page,
    targetStatus = statusFilter,
    dates = appliedDates
  ) => {
    setLoadingList(true);
    setErrorMessage('');
    try {
      const data = await listarMensajes({
        page: targetPage,
        size: PAGE_SIZE,
        status: targetStatus,
        from: fechaLocalAInicioIso(dates.from),
        to: fechaLocalAFinIso(dates.to),
      });
      setPageData(data);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudieron cargar los mensajes de contacto.');
    } finally {
      setLoadingList(false);
    }
  }, [appliedDates, navigate, page, statusFilter]);

  useEffect(() => {
    cargarMensajes(page, statusFilter, appliedDates);
  }, [cargarMensajes, page, statusFilter, appliedDates]);

  const handleApplyDates = (event) => {
    event.preventDefault();
    if (fromInput && toInput && fromInput > toInput) {
      setErrorMessage("La fecha 'Desde' debe ser anterior o igual a 'Hasta'.");
      return;
    }
    setErrorMessage('');
    setNotice('');
    setPage(0);
    setAppliedDates({ from: fromInput, to: toInput });
  };

  const handleClearFilters = () => {
    setErrorMessage('');
    setNotice('');
    setStatusFilter('');
    setFromInput('');
    setToInput('');
    setPage(0);
    setAppliedDates({ from: '', to: '' });
  };

  const handleOpenDetail = async (id) => {
    setLoadingDetail(true);
    setErrorMessage('');
    setNotice('');
    try {
      const detail = await obtenerMensaje(id);
      setSelectedMessage(detail);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo cargar el mensaje.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleChangeStatus = async (id, nuevoEstado) => {
    setActionBusy(true);
    setErrorMessage('');
    setNotice('');
    try {
      const updated = await actualizarEstadoMensaje(id, nuevoEstado);
      if (selectedMessage?.id === id) {
        setSelectedMessage(updated);
      }
      setNotice(`Estado actualizado a ${getStatusBadge(nuevoEstado).label}.`);
      await cargarMensajes(page, statusFilter, appliedDates);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo actualizar el estado del mensaje.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setActionBusy(true);
    setErrorMessage('');
    setNotice('');
    try {
      await eliminarMensaje(confirmDelete.id);
      if (selectedMessage?.id === confirmDelete.id) {
        setSelectedMessage(null);
      }
      const remainingOnPage = pageData.content.length - 1;
      const nextPage = remainingOnPage === 0 && page > 0 ? page - 1 : page;
      setConfirmDelete(null);
      setNotice('Mensaje eliminado.');
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await cargarMensajes(nextPage, statusFilter, appliedDates);
      }
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo eliminar el mensaje.');
      setConfirmDelete(null);
    } finally {
      setActionBusy(false);
    }
  };

  const mensajes = pageData.content;

  return (
    <>
      <div className="card border-0 shadow-sm rounded-4 p-3 mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2 flex-wrap" role="group" aria-label="Filtrar mensajes por estado">
            {STATUS_FILTERS.map((filter) => (
              <Button
                key={filter.value || 'ALL'}
                variant={statusFilter === filter.value ? 'purple' : 'outline-purple'}
                size="sm"
                onClick={() => {
                  setNotice('');
                  setPage(0);
                  setStatusFilter(filter.value);
                }}
              >
                {filter.label}
              </Button>
            ))}
          </div>
          <Button
            variant="outline-purple"
            size="sm"
            onClick={() => cargarMensajes(page, statusFilter, appliedDates)}
            disabled={loadingList}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>Actualizar
          </Button>
        </div>

        <form className="row g-2 align-items-end" onSubmit={handleApplyDates}>
          <div className="col-sm-4 col-md-3">
            <label htmlFor="contacto-desde" className="form-label small fw-semibold mb-1">
              Desde
            </label>
            <input
              id="contacto-desde"
              type="date"
              className="form-control form-control-sm"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
            />
          </div>
          <div className="col-sm-4 col-md-3">
            <label htmlFor="contacto-hasta" className="form-label small fw-semibold mb-1">
              Hasta
            </label>
            <input
              id="contacto-hasta"
              type="date"
              className="form-control form-control-sm"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
            />
          </div>
          <div className="col-sm-4 col-md-6 d-flex gap-2">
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
        </form>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          {errorMessage}
        </div>
      )}

      {loadingDetail && <p className="text-muted">Cargando mensaje...</p>}

      {loadingList ? (
        <p className="text-muted">Cargando...</p>
      ) : (
        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Remitente</th>
                  <th scope="col">Asunto</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {mensajes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-4">
                      No hay mensajes de contacto para los criterios seleccionados.
                    </td>
                  </tr>
                ) : mensajes.map((msg) => {
                  const statusInfo = getStatusBadge(msg.estado);
                  return (
                    <tr key={msg.id}>
                      <td className="small text-nowrap">{formatearFechaHora(msg.creadoEn)}</td>
                      <td>
                        <div className="fw-semibold">{msg.nombre}</div>
                        <div className="small text-muted">{msg.correo}</div>
                        <Badge variant={msg.userId ? 'info' : 'secondary'} className="mt-1">
                          {msg.userId ? 'Cliente registrado' : 'Visitante'}
                        </Badge>
                      </td>
                      <td className="fw-medium">{msg.asunto}</td>
                      <td>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2 flex-wrap justify-content-end">
                          <Button
                            variant="outline-purple"
                            size="sm"
                            onClick={() => handleOpenDetail(msg.id)}
                          >
                            Ver mensaje
                          </Button>
                          {msg.estado === 'RECIBIDO' && (
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => handleChangeStatus(msg.id, 'LEIDO')}
                              disabled={actionBusy}
                            >
                              Marcar como leído
                            </Button>
                          )}
                          {msg.estado === 'LEIDO' && (
                            <Button
                              variant="outline-success"
                              size="sm"
                              onClick={() => handleChangeStatus(msg.id, 'CERRADO')}
                              disabled={actionBusy}
                            >
                              Cerrar
                            </Button>
                          )}
                          {msg.estado === 'CERRADO' && (
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={() => handleChangeStatus(msg.id, 'RECIBIDO')}
                              disabled={actionBusy}
                            >
                              Reabrir
                            </Button>
                          )}
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => setConfirmDelete(msg)}
                            disabled={actionBusy}
                          >
                            Eliminar
                          </Button>
                        </div>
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
                Página {pageData.page + 1} de {Math.max(1, pageData.totalPages)} ({pageData.totalElements} mensajes)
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

      {selectedMessage && (
        <div className="admin-modal-backdrop">
          <div
            className="admin-modal admin-modal-lg"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-contact-detail-title"
          >
            <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
              <div>
                <h2 id="admin-contact-detail-title" className="h5 text-purple fw-bold mb-1">
                  {selectedMessage.asunto}
                </h2>
                <p className="small text-muted mb-1">
                  <strong>{selectedMessage.nombre}</strong> ({selectedMessage.correo})
                </p>
                <Badge variant={selectedMessage.userId ? 'info' : 'secondary'}>
                  {selectedMessage.userId ? 'Cliente registrado' : 'Visitante'}
                </Badge>
              </div>
              <Badge variant={getStatusBadge(selectedMessage.estado).variant}>
                {getStatusBadge(selectedMessage.estado).label}
              </Badge>
            </div>

            <div className="d-flex gap-4 flex-wrap small text-muted mb-3 pb-2 border-bottom">
              <span><strong>Recibido:</strong> {formatearFechaHora(selectedMessage.creadoEn)}</span>
              <span><strong>Actualizado:</strong> {formatearFechaHora(selectedMessage.actualizadoEn)}</span>
            </div>

            <div className="bg-light rounded-3 p-3 mb-4 admin-message-body">
              {selectedMessage.mensaje}
            </div>

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div className="d-flex gap-2 flex-wrap">
                <a
                  href={buildMailtoHref(selectedMessage.correo, selectedMessage.asunto)}
                  className="btn btn-outline-purple btn-sm"
                >
                  <i className="bi bi-reply me-1"></i>Responder por correo
                </a>
                {selectedMessage.estado !== 'LEIDO' && (
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => handleChangeStatus(selectedMessage.id, 'LEIDO')}
                    disabled={actionBusy}
                  >
                    Marcar como leído
                  </Button>
                )}
                {selectedMessage.estado !== 'CERRADO' && (
                  <Button
                    variant="outline-success"
                    size="sm"
                    onClick={() => handleChangeStatus(selectedMessage.id, 'CERRADO')}
                    disabled={actionBusy}
                  >
                    Cerrar consulta
                  </Button>
                )}
                {selectedMessage.estado === 'CERRADO' && (
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => handleChangeStatus(selectedMessage.id, 'RECIBIDO')}
                    disabled={actionBusy}
                  >
                    Reabrir
                  </Button>
                )}
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => setConfirmDelete(selectedMessage)}
                  disabled={actionBusy}
                >
                  Eliminar
                </Button>
              </div>
              <Button variant="purple" size="sm" onClick={() => setSelectedMessage(null)}>
                Cerrar ventana
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="admin-modal-backdrop">
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-contact-delete-title"
          >
            <h2 id="admin-contact-delete-title" className="h5 text-purple fw-bold mb-2">
              Eliminar mensaje
            </h2>
            <p className="text-secondary mb-4">
              ¿Confirmas que deseas eliminar permanentemente el mensaje "{confirmDelete.asunto}" enviado por {confirmDelete.nombre}?
            </p>
            <div className="d-flex justify-content-end gap-2">
              <Button
                variant="outline-purple"
                size="sm"
                onClick={() => setConfirmDelete(null)}
                disabled={actionBusy}
              >
                Cancelar
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmDelete}
                disabled={actionBusy}
              >
                {actionBusy ? 'Procesando...' : 'Confirmar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
