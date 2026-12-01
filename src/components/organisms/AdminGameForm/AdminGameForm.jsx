import { useEffect, useState } from 'react';
import { FormField } from '@/components/molecules/FormField/FormField';
import { Input } from '@/components/atoms/Input/Input';
import { Button } from '@/components/atoms/Button/Button';
import { getImageUrl } from '@/utils/imageUtils';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_GALLERY_ITEMS = 20;

const REQ_FIELDS = [
  { key: 'so', label: 'Sistema operativo' },
  { key: 'procesador', label: 'Procesador' },
  { key: 'memoria', label: 'Memoria' },
  { key: 'graficos', label: 'Gráficos' },
  { key: 'directx', label: 'DirectX' },
  { key: 'almacenamiento', label: 'Almacenamiento' },
];

const emptyRequirements = () => ({
  so: '',
  procesador: '',
  memoria: '',
  graficos: '',
  directx: '',
  almacenamiento: '',
});

export const validarArchivoImagen = (file) => {
  if (!file) return 'Selecciona una imagen.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Solo se permiten imágenes JPG, PNG o WEBP.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'La imagen no puede superar los 5 MB.';
  }
  return null;
};

export const parsearListaComas = (texto) => {
  if (!texto || typeof texto !== 'string') return [];
  const seen = new Set();
  const result = [];
  texto.split(',').forEach((raw) => {
    const item = raw.trim();
    if (!item) return;
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  });
  return result;
};

export const esVideoValido = (value) => {
  const trimmed = (value || '').trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('src/')) return trimmed.length > 4;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const crearEstadoInicial = (initialData = null) => ({
  titulo: initialData?.titulo ?? '',
  precio: initialData?.precio != null ? String(initialData.precio) : '',
  categoria: initialData?.categoria ?? '',
  descripcionCorta: initialData?.descripcionCorta ?? '',
  descripcion: initialData?.descripcion ?? '',
  video: initialData?.video ?? '',
  imagen: initialData?.imagen ?? '',
  galeria: Array.isArray(initialData?.galeria) ? [...initialData.galeria] : [],
  detalles: {
    desarrollador: initialData?.detalles?.desarrollador ?? '',
    editor: initialData?.detalles?.editor ?? '',
    fechaLanzamiento: initialData?.detalles?.fechaLanzamiento ?? '',
    modos: Array.isArray(initialData?.detalles?.modos)
      ? initialData.detalles.modos.join(', ')
      : (initialData?.detalles?.modos ?? ''),
    idiomas: Array.isArray(initialData?.detalles?.idiomas)
      ? initialData.detalles.idiomas.join(', ')
      : (initialData?.detalles?.idiomas ?? ''),
  },
  requisitos: {
    minimos: {
      ...emptyRequirements(),
      ...(initialData?.requisitos?.minimos || {}),
    },
    recomendados: {
      ...emptyRequirements(),
      ...(initialData?.requisitos?.recomendados || {}),
    },
  },
});

export const construirPayloadJuego = (formState) => {
  const videoTrimmed = (formState.video || '').trim();
  return {
    titulo: formState.titulo.trim(),
    precio: Number(formState.precio),
    categoria: formState.categoria.trim(),
    imagen: formState.imagen.trim(),
    descripcionCorta: formState.descripcionCorta.trim(),
    descripcion: formState.descripcion.trim(),
    video: videoTrimmed || null,
    galeria: formState.galeria.map((item) => item.trim()).filter(Boolean),
    detalles: {
      desarrollador: formState.detalles.desarrollador.trim(),
      editor: formState.detalles.editor.trim(),
      fechaLanzamiento: formState.detalles.fechaLanzamiento.trim(),
      modos: parsearListaComas(formState.detalles.modos),
      idiomas: parsearListaComas(formState.detalles.idiomas),
    },
    requisitos: {
      minimos: {
        so: formState.requisitos.minimos.so.trim(),
        procesador: formState.requisitos.minimos.procesador.trim(),
        memoria: formState.requisitos.minimos.memoria.trim(),
        graficos: formState.requisitos.minimos.graficos.trim(),
        directx: formState.requisitos.minimos.directx.trim(),
        almacenamiento: formState.requisitos.minimos.almacenamiento.trim(),
      },
      recomendados: {
        so: formState.requisitos.recomendados.so.trim(),
        procesador: formState.requisitos.recomendados.procesador.trim(),
        memoria: formState.requisitos.recomendados.memoria.trim(),
        graficos: formState.requisitos.recomendados.graficos.trim(),
        directx: formState.requisitos.recomendados.directx.trim(),
        almacenamiento: formState.requisitos.recomendados.almacenamiento.trim(),
      },
    },
  };
};

export const validarFormularioJuego = (formState) => {
  const errors = {};

  if (!formState.titulo.trim()) errors.titulo = 'El título es obligatorio.';
  else if (formState.titulo.trim().length > 150) errors.titulo = 'Máximo 150 caracteres.';

  const precioNum = Number(formState.precio);
  if (formState.precio === '' || formState.precio === null || formState.precio === undefined) {
    errors.precio = 'El precio es obligatorio.';
  } else if (!Number.isInteger(precioNum) || precioNum <= 0) {
    errors.precio = 'El precio debe ser un entero mayor a 0.';
  }

  if (!formState.categoria.trim()) errors.categoria = 'La categoría es obligatoria.';
  else if (formState.categoria.trim().length > 100) errors.categoria = 'Máximo 100 caracteres.';

  if (!formState.descripcionCorta.trim()) {
    errors.descripcionCorta = 'La descripción corta es obligatoria.';
  } else if (formState.descripcionCorta.trim().length > 500) {
    errors.descripcionCorta = 'Máximo 500 caracteres.';
  }

  if (!formState.descripcion.trim()) {
    errors.descripcion = 'La descripción es obligatoria.';
  } else if (formState.descripcion.trim().length > 10000) {
    errors.descripcion = 'Máximo 10000 caracteres.';
  }

  if (!esVideoValido(formState.video)) {
    errors.video = 'Debe ser una URL https:// válida o una ruta que empiece con src/.';
  }

  if (!formState.imagen.trim()) {
    errors.imagen = 'La portada es obligatoria.';
  }

  if (!Array.isArray(formState.galeria) || formState.galeria.length < 1) {
    errors.galeria = 'Agrega al menos 1 foto a la galería.';
  } else if (formState.galeria.length > MAX_GALLERY_ITEMS) {
    errors.galeria = `La galería puede tener máximo ${MAX_GALLERY_ITEMS} fotos.`;
  }

  if (!formState.detalles.desarrollador.trim()) {
    errors['detalles.desarrollador'] = 'El desarrollador es obligatorio.';
  }
  if (!formState.detalles.editor.trim()) {
    errors['detalles.editor'] = 'El editor es obligatorio.';
  }
  if (!formState.detalles.fechaLanzamiento.trim()) {
    errors['detalles.fechaLanzamiento'] = 'La fecha de lanzamiento es obligatoria.';
  }

  const modos = parsearListaComas(formState.detalles.modos);
  if (modos.length < 1) {
    errors['detalles.modos'] = 'Ingresa al menos un modo de juego.';
  } else if (modos.length > 20) {
    errors['detalles.modos'] = 'Máximo 20 modos.';
  }

  const idiomas = parsearListaComas(formState.detalles.idiomas);
  if (idiomas.length < 1) {
    errors['detalles.idiomas'] = 'Ingresa al menos un idioma.';
  } else if (idiomas.length > 20) {
    errors['detalles.idiomas'] = 'Máximo 20 idiomas.';
  }

  ['minimos', 'recomendados'].forEach((level) => {
    REQ_FIELDS.forEach(({ key, label }) => {
      if (!formState.requisitos[level][key].trim()) {
        errors[`requisitos.${level}.${key}`] = `${label} es obligatorio.`;
      }
    });
  });

  return errors;
};

export const mapearFieldErrors = (fieldErrors = []) => {
  const mapped = {};
  if (!Array.isArray(fieldErrors)) return mapped;

  fieldErrors.forEach((item) => {
    if (!item?.field || !item?.message) return;
    const normalizedField = item.field.replace(/\[\d+\]/g, '');
    if (!mapped[normalizedField]) {
      mapped[normalizedField] = item.message;
    }
  });

  return mapped;
};

export const AdminGameForm = ({
  initialData = null,
  isEditing = false,
  onSubmit,
  onUploadPhoto,
  onCancel,
}) => {
  const [form, setForm] = useState(() => crearEstadoInicial(initialData));
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm(crearEstadoInicial(initialData));
    setErrors({});
    setGeneralError('');
  }, [initialData]);

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  };

  const setDetalle = (field, value) => {
    setForm((prev) => ({
      ...prev,
      detalles: { ...prev.detalles, [field]: value },
    }));
    clearFieldError(`detalles.${field}`);
  };

  const setRequisito = (level, field, value) => {
    setForm((prev) => ({
      ...prev,
      requisitos: {
        ...prev.requisitos,
        [level]: { ...prev.requisitos[level], [field]: value },
      },
    }));
    clearFieldError(`requisitos.${level}.${field}`);
  };

  const handleCoverUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationError = validarArchivoImagen(file);
    if (validationError) {
      setErrors((prev) => ({ ...prev, imagen: validationError }));
      return;
    }

    clearFieldError('imagen');
    setUploadingCover(true);
    try {
      const ruta = await onUploadPhoto(file);
      setForm((prev) => ({ ...prev, imagen: ruta }));
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        imagen: error?.message || 'No se pudo subir la portada.',
      }));
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    if (form.galeria.length + files.length > MAX_GALLERY_ITEMS) {
      setErrors((prev) => ({
        ...prev,
        galeria: `La galería puede tener máximo ${MAX_GALLERY_ITEMS} fotos.`,
      }));
      return;
    }

    for (const file of files) {
      const validationError = validarArchivoImagen(file);
      if (validationError) {
        setErrors((prev) => ({ ...prev, galeria: validationError }));
        return;
      }
    }

    clearFieldError('galeria');
    setUploadingGallery(true);
    try {
      const uploadedPaths = [];
      for (const file of files) {
        const ruta = await onUploadPhoto(file);
        uploadedPaths.push(ruta);
      }
      setForm((prev) => ({
        ...prev,
        galeria: [...prev.galeria, ...uploadedPaths],
      }));
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        galeria: error?.message || 'No se pudo subir la imagen a la galería.',
      }));
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleRemoveGalleryPhoto = (indexToRemove) => {
    setForm((prev) => ({
      ...prev,
      galeria: prev.galeria.filter((_, index) => index !== indexToRemove),
    }));
    clearFieldError('galeria');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setGeneralError('');

    const clientErrors = validarFormularioJuego(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(construirPayloadJuego(form));
    } catch (error) {
      if (error?.status === 400 && Array.isArray(error.fieldErrors) && error.fieldErrors.length > 0) {
        setErrors(mapearFieldErrors(error.fieldErrors));
      } else {
        setGeneralError(error?.message || 'No se pudo guardar el juego.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card border-0 shadow-sm p-4 p-md-5 rounded-4">
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-purple">
        <h2 className="h4 text-purple fw-bold mb-0">
          {isEditing ? 'Editar juego' : 'Nuevo juego'}
        </h2>
        <Button variant="outline-purple" size="sm" onClick={onCancel} disabled={submitting}>
          Volver a la tabla
        </Button>
      </div>

      {generalError && (
        <div className="alert alert-danger" role="alert">
          {generalError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <FormField
              id="admin-titulo"
              label="Título"
              required
              error={errors.titulo}
              control={(
                <Input
                  type="text"
                  maxLength={150}
                  value={form.titulo}
                  onChange={(e) => setField('titulo', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-3">
            <FormField
              id="admin-precio"
              label="Precio (CLP)"
              required
              error={errors.precio}
              control={(
                <Input
                  type="number"
                  min={1}
                  step={1}
                  value={form.precio}
                  onChange={(e) => setField('precio', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-3">
            <FormField
              id="admin-categoria"
              label="Categoría"
              required
              error={errors.categoria}
              control={(
                <Input
                  type="text"
                  maxLength={100}
                  value={form.categoria}
                  onChange={(e) => setField('categoria', e.target.value)}
                />
              )}
            />
          </div>
        </div>

        <FormField
          id="admin-descripcion-corta"
          label="Descripción corta"
          required
          hint={`${form.descripcionCorta.length}/500 caracteres`}
          error={errors.descripcionCorta}
          control={(
            <Input
              as="textarea"
              rows={2}
              maxLength={500}
              value={form.descripcionCorta}
              onChange={(e) => setField('descripcionCorta', e.target.value)}
            />
          )}
        />

        <FormField
          id="admin-descripcion"
          label="Descripción completa"
          required
          hint={`${form.descripcion.length}/10000 caracteres. Admite saltos de línea.`}
          error={errors.descripcion}
          control={(
            <Input
              as="textarea"
              rows={5}
              maxLength={10000}
              value={form.descripcion}
              onChange={(e) => setField('descripcion', e.target.value)}
            />
          )}
        />

        <FormField
          id="admin-video"
          label="Video (opcional)"
          hint="URL https:// o ruta que empiece con src/ (ej. src/videos/trailer.webm)."
          error={errors.video}
          control={(
            <Input
              type="text"
              maxLength={2048}
              placeholder="https://... o src/videos/..."
              value={form.video}
              onChange={(e) => setField('video', e.target.value)}
            />
          )}
        />

        <hr className="my-4" />
        <h3 className="h5 text-purple fw-bold mb-3">Imágenes</h3>

        <div className="mb-4">
          <label htmlFor="admin-portada" className="form-label fw-semibold">
            Portada <span className="text-danger">*</span>
          </label>
          <input
            id="admin-portada"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={`form-control ${errors.imagen ? 'is-invalid' : ''}`}
            onChange={handleCoverUpload}
            disabled={uploadingCover || submitting}
          />
          <div className="form-text small">
            JPG, PNG o WEBP, máximo 5 MB. {isEditing ? 'Si ya existe portada, solo sube un archivo para reemplazarla.' : ''}
          </div>
          {uploadingCover && <div className="small text-purple mt-1">Subiendo portada...</div>}
          {errors.imagen && <div className="invalid-feedback d-block">{errors.imagen}</div>}
          {form.imagen && (
            <div className="mt-2 d-flex align-items-center gap-3">
              <img
                src={getImageUrl(form.imagen)}
                alt="Vista previa de portada"
                className="admin-cover-preview rounded border"
              />
              <span className="small text-muted text-break">{form.imagen}</span>
            </div>
          )}
        </div>

        <div className="mb-4">
          <label htmlFor="admin-galeria" className="form-label fw-semibold">
            Galería (1 a 20 fotos) <span className="text-danger">*</span>
          </label>
          <input
            id="admin-galeria"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className={`form-control ${errors.galeria ? 'is-invalid' : ''}`}
            onChange={handleGalleryUpload}
            disabled={uploadingGallery || submitting || form.galeria.length >= MAX_GALLERY_ITEMS}
          />
          <div className="form-text small">
            {form.galeria.length}/{MAX_GALLERY_ITEMS} fotos cargadas. Solo JPG, PNG o WEBP de hasta 5 MB.
          </div>
          {uploadingGallery && <div className="small text-purple mt-1">Subiendo fotos de galería...</div>}
          {errors.galeria && <div className="invalid-feedback d-block">{errors.galeria}</div>}
          {form.galeria.length > 0 && (
            <div className="row g-2 mt-2">
              {form.galeria.map((path, index) => (
                <div key={`${path}-${index}`} className="col-6 col-sm-4 col-md-3">
                  <div className="border rounded p-2 text-center bg-light">
                    <img
                      src={getImageUrl(path)}
                      alt={`Galería ${index + 1}`}
                      className="admin-gallery-preview rounded mb-2"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm w-100"
                      onClick={() => handleRemoveGalleryPhoto(index)}
                      aria-label={`Quitar foto ${index + 1}`}
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <hr className="my-4" />
        <h3 className="h5 text-purple fw-bold mb-3">Ficha técnica</h3>

        <div className="row g-3">
          <div className="col-12 col-md-4">
            <FormField
              id="admin-desarrollador"
              label="Desarrollador"
              required
              error={errors['detalles.desarrollador']}
              control={(
                <Input
                  type="text"
                  maxLength={150}
                  value={form.detalles.desarrollador}
                  onChange={(e) => setDetalle('desarrollador', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-4">
            <FormField
              id="admin-editor"
              label="Editor"
              required
              error={errors['detalles.editor']}
              control={(
                <Input
                  type="text"
                  maxLength={150}
                  value={form.detalles.editor}
                  onChange={(e) => setDetalle('editor', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-4">
            <FormField
              id="admin-fecha-lanzamiento"
              label="Fecha de lanzamiento"
              required
              error={errors['detalles.fechaLanzamiento']}
              control={(
                <Input
                  type="date"
                  value={form.detalles.fechaLanzamiento}
                  onChange={(e) => setDetalle('fechaLanzamiento', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-6">
            <FormField
              id="admin-modos"
              label="Modos"
              required
              hint="Separa cada modo con comas (ej. Un jugador, Cooperativo en línea)."
              error={errors['detalles.modos']}
              control={(
                <Input
                  type="text"
                  value={form.detalles.modos}
                  onChange={(e) => setDetalle('modos', e.target.value)}
                />
              )}
            />
          </div>
          <div className="col-12 col-md-6">
            <FormField
              id="admin-idiomas"
              label="Idiomas"
              required
              hint="Separa cada idioma con comas (ej. Español, Inglés)."
              error={errors['detalles.idiomas']}
              control={(
                <Input
                  type="text"
                  value={form.detalles.idiomas}
                  onChange={(e) => setDetalle('idiomas', e.target.value)}
                />
              )}
            />
          </div>
        </div>

        <hr className="my-4" />
        <h3 className="h5 text-purple fw-bold mb-3">Requisitos del sistema</h3>

        <div className="row g-4">
          {[
            { level: 'minimos', title: 'Requisitos mínimos' },
            { level: 'recomendados', title: 'Requisitos recomendados' },
          ].map(({ level, title }) => (
            <div key={level} className="col-12 col-lg-6">
              <div className="p-3 rounded-3 bg-purple-light h-100">
                <h4 className="h6 text-purple fw-bold mb-3">{title}</h4>
                {REQ_FIELDS.map(({ key, label }) => (
                  <FormField
                    key={`${level}-${key}`}
                    id={`admin-req-${level}-${key}`}
                    label={`${label} (${level === 'minimos' ? 'mín.' : 'rec.'})`}
                    required
                    error={errors[`requisitos.${level}.${key}`]}
                    control={(
                      <Input
                        type="text"
                        maxLength={300}
                        value={form.requisitos[level][key]}
                        onChange={(e) => setRequisito(level, key, e.target.value)}
                      />
                    )}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="d-flex justify-content-end gap-2 mt-4">
          <Button variant="outline-purple" onClick={onCancel} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="purple"
            disabled={submitting || uploadingCover || uploadingGallery}
          >
            {submitting ? 'Guardando...' : 'Guardar juego'}
          </Button>
        </div>
      </form>
    </div>
  );
};
