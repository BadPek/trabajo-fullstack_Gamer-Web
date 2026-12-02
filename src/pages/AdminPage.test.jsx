import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import {
  actualizar,
  archivar,
  crear,
  listar,
  obtener,
  reactivar,
  subirFoto,
} from '@/services/adminCatalogoApi';
import { AdminPage } from './AdminPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

vi.mock('@/services/adminCatalogoApi', () => ({
  listar: vi.fn(),
  obtener: vi.fn(),
  crear: vi.fn(),
  actualizar: vi.fn(),
  archivar: vi.fn(),
  reactivar: vi.fn(),
  subirFoto: vi.fn(),
}));

const mockGames = [
  {
    id: 'uuid-1',
    status: 'ACTIVE',
    titulo: 'Elden Ring',
    precio: 59990,
    categoria: 'Action RPG',
    imagen: 'src/img/elden_ring.jpg',
  },
  {
    id: 'uuid-2',
    status: 'ARCHIVED',
    titulo: 'Juego Archivado',
    precio: 39990,
    categoria: 'Aventura',
    imagen: 'media/archivado.jpg',
  },
];

const mockDetail = {
  id: 'uuid-1',
  status: 'ACTIVE',
  titulo: 'Elden Ring',
  precio: 59990,
  categoria: 'Action RPG',
  imagen: 'src/img/elden_ring.jpg',
  descripcionCorta: 'Descripción corta',
  descripcion: 'Descripción completa',
  video: 'src/videos/baldurs.webm',
  galeria: ['src/img/elden_ring.jpg'],
  detalles: {
    desarrollador: 'FromSoftware Inc.',
    editor: 'Bandai Namco',
    fechaLanzamiento: '2022-02-25',
    modos: ['Un jugador', 'Cooperativo'],
    idiomas: ['Español', 'Inglés'],
  },
  requisitos: {
    minimos: {
      so: 'Windows 10',
      procesador: 'i5',
      memoria: '12 GB',
      graficos: 'GTX 1060',
      directx: '12',
      almacenamiento: '60 GB',
    },
    recomendados: {
      so: 'Windows 11',
      procesador: 'i7',
      memoria: '16 GB',
      graficos: 'GTX 1070',
      directx: '12',
      almacenamiento: '60 GB SSD',
    },
  },
};

const renderAdminPage = () => render(
  <MemoryRouter initialEntries={['/admin']}>
    <Routes>
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/login" element={<div>Login Redirigido</div>} />
    </Routes>
  </MemoryRouter>
);

describe('AdminPage', () => {
  const logoutMock = vi.fn();

  beforeEach(() => {
    logoutMock.mockResolvedValue(undefined);
    useSesion.mockReturnValue({
      usuario: { correo: 'admin-test@duoc.cl', nombre: 'Admin', rol: 'ADMINISTRADOR' },
      cargando: false,
      login: vi.fn(),
      registrar: vi.fn(),
      logout: logoutMock,
    });
    listar.mockResolvedValue(mockGames);
    obtener.mockResolvedValue(mockDetail);
    archivar.mockResolvedValue(null);
    reactivar.mockResolvedValue(null);
    actualizar.mockResolvedValue(mockDetail);
    crear.mockResolvedValue(mockDetail);
    subirFoto.mockResolvedValue('media/nueva.png');
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra la tabla con estados Activo/Archivado y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    expect(await screen.findByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('admin-test@duoc.cl')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Archivado')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(await screen.findByText('Login Redirigido')).toBeInTheDocument();
  });

  it('permite archivar y reactivar juegos usando un modal de React (sin window.confirm)', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    renderAdminPage();

    await screen.findByText('Elden Ring');

    await user.click(screen.getByRole('button', { name: 'Archivar' }));
    const archiveDialog = screen.getByRole('dialog');
    expect(archiveDialog).toHaveTextContent('Elden Ring');
    await user.click(within(archiveDialog).getByRole('button', { name: 'Confirmar' }));

    expect(archivar).toHaveBeenCalledWith('uuid-1');

    await user.click(screen.getByRole('button', { name: 'Reactivar' }));
    const reactivateDialog = screen.getByRole('dialog');
    expect(reactivateDialog).toHaveTextContent('Juego Archivado');
    await user.click(within(reactivateDialog).getByRole('button', { name: 'Confirmar' }));

    expect(reactivar).toHaveBeenCalledWith('uuid-2');
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('al editar carga el detalle con obtener(id), conserva rutas existentes y muestra Juego guardado', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText('Elden Ring');
    const editButtons = screen.getAllByRole('button', { name: 'Editar' });
    await user.click(editButtons[0]);

    expect(await screen.findByRole('heading', { name: 'Editar juego' })).toBeInTheDocument();
    expect(obtener).toHaveBeenCalledWith('uuid-1');
    expect(screen.getByLabelText(/Modos/i)).toHaveValue('Un jugador, Cooperativo');
    expect(screen.getByLabelText(/Idiomas/i)).toHaveValue('Español, Inglés');
    expect(screen.getByLabelText(/Video/i)).toHaveValue('src/videos/baldurs.webm');

    await user.click(screen.getByRole('button', { name: 'Guardar juego' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Juego guardado');
    expect(actualizar).toHaveBeenCalledWith(
      'uuid-1',
      expect.objectContaining({
        imagen: 'src/img/elden_ring.jpg',
        galeria: ['src/img/elden_ring.jpg'],
        video: 'src/videos/baldurs.webm',
      })
    );
    expect(subirFoto).not.toHaveBeenCalled();
  });
});
