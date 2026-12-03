import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { AdminGameForm } from '@/components/organisms/AdminGameForm/AdminGameForm';
import {
  actualizar,
  archivar,
  crear,
  listar,
  obtener,
  reactivar,
  subirFoto,
} from '@/services/adminCatalogoApi';
import { formatearMonedaClp } from '@/utils/adminFormatUtils';
import { getImageUrl } from '@/utils/imageUtils';

const STATUS_FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'ARCHIVED', label: 'Archivados' },
];

export const AdminCatalogoSection = () => {
  const navigate = useNavigate();
  const [juegos, setJuegos] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [view, setView] = useState('table'); // 'table' | 'create' | 'edit'
  const [editingGame, setEditingGame] = useState(null);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const cargarListado = useCallback(async (status = statusFilter) => {
    setLoadingList(true);
    setErrorMessage('');
    try {
      const items = status ? await listar(status) : await listar();
      setJuegos(items);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo cargar el listado de juegos.');
    } finally {
      setLoadingList(false);
    }
  }, [navigate, statusFilter]);

  useEffect(() => {
    cargarListado(statusFilter);
  }, [cargarListado, statusFilter]);

  const handleOpenCreate = () => {
    setNotice('');
    setErrorMessage('');
    setEditingGame(null);
    setView('create');
  };

  const handleOpenEdit = async (id) => {
    setNotice('');
    setErrorMessage('');
    setLoadingDetail(true);
    try {
      const detail = await obtener(id);
      setEditingGame(detail);
      setView('edit');
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo cargar el detalle del juego.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveGame = async (payload) => {
    if (view === 'edit' && editingGame?.id) {
      await actualizar(editingGame.id, payload);
    } else {
      await crear(payload);
    }
    setEditingGame(null);
    setView('table');
    setNotice('Juego guardado');
    await cargarListado(statusFilter);
  };

  const handleConfirmStatusChange = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    setErrorMessage('');
    setNotice('');

    try {
      if (confirmAction.type === 'archivar') {
        await archivar(confirmAction.game.id);
      } else {
        await reactivar(confirmAction.game.id);
      }
      setConfirmAction(null);
      await cargarListado(statusFilter);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        navigate('/login', { replace: true });
        return;
      }
      setErrorMessage(error?.message || 'No se pudo actualizar el estado del juego.');
      setConfirmAction(null);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <>
      {view === 'table' && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2 flex-wrap" role="group" aria-label="Filtrar juegos por estado">
            {STATUS_FILTERS.map((filter) => (
              <Button
                key={filter.value || 'ALL'}
                variant={statusFilter === filter.value ? 'purple' : 'outline-purple'}
                size="sm"
                onClick={() => {
                  setNotice('');
                  setStatusFilter(filter.value);
                }}
              >
                {filter.label}
              </Button>
            ))}
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button
              variant="outline-purple"
              size="sm"
              onClick={() => cargarListado(statusFilter)}
              disabled={loadingList}
            >
              <i className="bi bi-arrow-clockwise me-1"></i>Actualizar
            </Button>
            <Button variant="purple" size="sm" onClick={handleOpenCreate}>
              <i className="bi bi-plus-lg me-1"></i>Nuevo juego
            </Button>
          </div>
        </div>
      )}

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

      {loadingDetail && <p className="text-muted">Cargando...</p>}

      {view === 'table' ? (
        loadingList ? (
          <p className="text-muted">Cargando...</p>
        ) : (
          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Portada</th>
                    <th scope="col">Título</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Categoría</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {juegos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-muted py-4">
                        No hay juegos registrados.
                      </td>
                    </tr>
                  ) : juegos.map((juego) => {
                    const isActive = juego.status === 'ACTIVE';
                    return (
                      <tr key={juego.id}>
                        <td>
                          <img
                            src={getImageUrl(juego.imagen)}
                            alt={juego.titulo}
                            className="admin-table-thumb rounded"
                          />
                        </td>
                        <td className="fw-semibold">{juego.titulo}</td>
                        <td>{formatearMonedaClp(juego.precio)}</td>
                        <td>{juego.categoria}</td>
                        <td>
                          <Badge variant={isActive ? 'success' : 'dark'}>
                            {isActive ? 'Activo' : 'Archivado'}
                          </Badge>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <Button
                              variant="outline-purple"
                              size="sm"
                              onClick={() => handleOpenEdit(juego.id)}
                            >
                              Editar
                            </Button>
                            {isActive ? (
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => setConfirmAction({ type: 'archivar', game: juego })}
                              >
                                Archivar
                              </Button>
                            ) : (
                              <Button
                                variant="outline-success"
                                size="sm"
                                onClick={() => setConfirmAction({ type: 'reactivar', game: juego })}
                              >
                                Reactivar
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        <AdminGameForm
          initialData={view === 'edit' ? editingGame : null}
          isEditing={view === 'edit'}
          onSubmit={handleSaveGame}
          onUploadPhoto={subirFoto}
          onCancel={() => {
            setEditingGame(null);
            setView('table');
          }}
        />
      )}

      {confirmAction && (
        <div className="admin-modal-backdrop">
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-confirm-title"
          >
            <h2 id="admin-confirm-title" className="h5 text-purple fw-bold mb-2">
              {confirmAction.type === 'archivar' ? 'Archivar juego' : 'Reactivar juego'}
            </h2>
            <p className="text-secondary mb-4">
              {confirmAction.type === 'archivar'
                ? `¿Confirmas que deseas archivar "${confirmAction.game.titulo}"? Dejará de mostrarse en el catálogo público.`
                : `¿Confirmas que deseas reactivar "${confirmAction.game.titulo}" para que vuelva al catálogo público?`}
            </p>
            <div className="d-flex justify-content-end gap-2">
              <Button
                variant="outline-purple"
                size="sm"
                onClick={() => setConfirmAction(null)}
                disabled={actionBusy}
              >
                Cancelar
              </Button>
              <Button
                variant={confirmAction.type === 'archivar' ? 'danger' : 'success'}
                size="sm"
                onClick={handleConfirmStatusChange}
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
