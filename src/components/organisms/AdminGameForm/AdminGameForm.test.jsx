import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminGameForm,
  construirPayloadJuego,
  esVideoValido,
  MAX_IMAGE_SIZE_BYTES,
  parsearListaComas,
  validarArchivoImagen,
} from './AdminGameForm';

const validInitialData = {
  titulo: 'Juego Demo',
  precio: 49990,
  categoria: 'RPG',
  descripcionCorta: 'Resumen breve',
  descripcion: 'Línea 1\nLínea 2',
  video: 'src/videos/baldurs.webm',
  imagen: 'src/img/elden_ring.jpg',
  galeria: ['src/img/elden_ring.jpg'],
  detalles: {
    desarrollador: 'Studio Demo',
    editor: 'Publisher Demo',
    fechaLanzamiento: '2024-05-10',
    modos: ['Un jugador', 'Cooperativo'],
    idiomas: ['Español', 'Inglés'],
  },
  requisitos: {
    minimos: {
      so: 'Windows 10',
      procesador: 'i5',
      memoria: '8 GB',
      graficos: 'GTX 1060',
      directx: '12',
      almacenamiento: '50 GB',
    },
    recomendados: {
      so: 'Windows 11',
      procesador: 'i7',
      memoria: '16 GB',
      graficos: 'RTX 2060',
      directx: '12',
      almacenamiento: '50 GB SSD',
    },
  },
};

describe('AdminGameForm', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('convierte modos e idiomas separados por comas a listas sin repetidos al armar el JSON', () => {
    expect(parsearListaComas('Un jugador, Cooperativo, un jugador,  , JcJ')).toEqual([
      'Un jugador',
      'Cooperativo',
      'JcJ',
    ]);

    const payload = construirPayloadJuego({
      ...validInitialData,
      precio: '59990',
      video: '   ',
      detalles: {
        ...validInitialData.detalles,
        modos: 'Un jugador, Cooperativo, Un jugador',
        idiomas: 'Español, Inglés, español',
      },
    });

    expect(payload.precio).toBe(59990);
    expect(payload.video).toBeNull();
    expect(payload.detalles.modos).toEqual(['Un jugador', 'Cooperativo']);
    expect(payload.detalles.idiomas).toEqual(['Español', 'Inglés']);
  });

  it('valida video aceptando vacío, https:// y rutas src/, rechazando http://', () => {
    expect(esVideoValido('')).toBe(true);
    expect(esVideoValido('https://cdn.example.com/trailer.webm')).toBe(true);
    expect(esVideoValido('src/videos/baldurs.webm')).toBe(true);
    expect(esVideoValido('http://inseguro.com/video.mp4')).toBe(false);
    expect(esVideoValido('no-es-url')).toBe(false);
  });

  it('valida campos obligatorios antes de enviar el formulario', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <AdminGameForm
        onSubmit={onSubmit}
        onUploadPhoto={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Guardar juego' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('El título es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El precio es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La portada es obligatoria.')).toBeInTheDocument();
    expect(screen.getByText('Agrega al menos 1 foto a la galería.')).toBeInTheDocument();
    expect(screen.getByText('El desarrollador es obligatorio.')).toBeInTheDocument();
  });

  it('valida tipo y tamaño de foto antes de llamar a subirFoto', async () => {
    const onUploadPhoto = vi.fn().mockResolvedValue('media/valida.png');

    render(
      <AdminGameForm
        onSubmit={vi.fn()}
        onUploadPhoto={onUploadPhoto}
        onCancel={vi.fn()}
      />
    );

    const coverInput = screen.getByLabelText(/Portada/i);

    const invalidTypeFile = new File(['data'], 'doc.pdf', { type: 'application/pdf' });
    fireEvent.change(coverInput, { target: { files: [invalidTypeFile] } });
    expect(screen.getByText('Solo se permiten imágenes JPG, PNG o WEBP.')).toBeInTheDocument();
    expect(onUploadPhoto).not.toHaveBeenCalled();

    const oversizedFile = new File(['x'], 'grande.jpg', { type: 'image/jpeg' });
    Object.defineProperty(oversizedFile, 'size', { value: MAX_IMAGE_SIZE_BYTES + 1 });
    expect(validarArchivoImagen(oversizedFile)).toBe('La imagen no puede superar los 5 MB.');

    fireEvent.change(coverInput, { target: { files: [oversizedFile] } });
    expect(screen.getByText('La imagen no puede superar los 5 MB.')).toBeInTheDocument();
    expect(onUploadPhoto).not.toHaveBeenCalled();

    const validFile = new File(['img'], 'ok.webp', { type: 'image/webp' });
    fireEvent.change(coverInput, { target: { files: [validFile] } });
    expect(await screen.findByAltText('Vista previa de portada')).toBeInTheDocument();
    expect(onUploadPhoto).toHaveBeenCalledWith(validFile);
  });

  it('muestra los fieldErrors del backend (400) junto a cada campo', async () => {
    const user = userEvent.setup();
    const error400 = new Error('Campos inválidos');
    error400.status = 400;
    error400.fieldErrors = [
      { field: 'titulo', message: 'El título ya existe.' },
      { field: 'detalles.editor', message: 'Editor no permitido.' },
      { field: 'requisitos.minimos.so', message: 'SO mínimo inválido.' },
    ];
    const onSubmit = vi.fn().mockRejectedValue(error400);

    render(
      <AdminGameForm
        initialData={validInitialData}
        isEditing
        onSubmit={onSubmit}
        onUploadPhoto={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Guardar juego' }));

    expect(await screen.findByText('El título ya existe.')).toBeInTheDocument();
    expect(screen.getByText('Editor no permitido.')).toBeInTheDocument();
    expect(screen.getByText('SO mínimo inválido.')).toBeInTheDocument();
  });
});
