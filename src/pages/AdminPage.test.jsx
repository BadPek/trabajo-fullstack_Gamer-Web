import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, getAdminUser, logout, refrescar } from '@/services/authApi';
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

vi.mock('@/services/authApi', () => ({
  getAccessToken: vi.fn(),
  getAdminUser: vi.fn(),
  refrescar: vi.fn(),
  logout: vi.fn(),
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
      <Route path="/admin/login" element={<div>Login Admin Redirigido</div>} />
    </Routes>
  </MemoryRouter>
);

describe('AdminPage', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-memoria');
    getAdminUser.mockReturnValue({ correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' });
    listar.mockResolvedValue(mockGames);
    obtener.mockResolvedValue(mockDetail);
    archivar.mockResolvedValue(null);
    reactivar.mockResolvedValue(null);
    actualizar.mockResolvedValue(mockDetail);
    crear.mockResolvedValue(mockDetail);
    subirFoto.mockResolvedValue('media/nueva.png');
    logout.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('redirige a /admin/login si no hay sesión en memoria y refrescar() falla', async () => {
    getAccessToken.mockReturnValue(null);
    getAdminUser.mockReturnValue(null);
    refrescar.mockRejectedValue(new Error('Sin sesión'));

    renderAdminPage();

    expect(await screen.findByText('Login Admin Redirigido')).toBeInTheDocument();
    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(listar).not.toHaveBeenCalled();
  });

  it('intenta refrescar() al recargar sin token en memoria y muestra la tabla si responde bien', async () => {
    getAccessToken.mockReturnValue(null);
    getAdminUser.mockReturnValue(null);
    refrescar.mockResolvedValue({
      accessToken: 'token-refrescado',
      user: { correo: 'admin-test@example.test', rol: 'ADMINISTRADOR' },
    });

    renderAdminPage();

    expect(await screen.findByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('admin-test@example.test')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Archivado')).toBeInTheDocument();
    expect(refrescar).toHaveBeenCalledTimes(1);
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
