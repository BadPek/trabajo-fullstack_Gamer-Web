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
import {
  actualizarEstadoMensaje,
  eliminarMensaje,
  listarMensajes,
  obtenerMensaje,
} from '@/services/adminContactoApi';
import { listarPedidos, obtenerPedido } from '@/services/adminPedidoApi';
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

vi.mock('@/services/adminPedidoApi', () => ({
  listarPedidos: vi.fn(),
  obtenerPedido: vi.fn(),
}));

vi.mock('@/services/adminContactoApi', () => ({
  listarMensajes: vi.fn(),
  obtenerMensaje: vi.fn(),
  actualizarEstadoMensaje: vi.fn(),
  eliminarMensaje: vi.fn(),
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

const mockOrders = [
  {
    id: '11111111-2222-4333-8444-555555555555',
    estado: 'REGISTRADO_SIN_PAGO',
    moneda: 'CLP',
    total: 53991,
    creadoEn: '2026-04-10T15:30:00Z',
    items: [
      {
        productoId: 'uuid-1',
        nombreProducto: 'Elden Ring',
        cantidad: 1,
        precioUnitario: 59990,
        subtotal: 59990,
      },
    ],
  },
];

const mockMessages = [
  {
    id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    userId: 'user-123',
    nombre: 'Camila Rojas',
    correo: 'camila@duoc.cl',
    asunto: 'Consulta sobre envío digital',
    mensaje: 'Hola, ¿cuánto demora en llegar el código del juego?',
    estado: 'RECIBIDO',
    creadoEn: '2026-04-11T10:00:00Z',
    actualizadoEn: '2026-04-11T10:00:00Z',
  },
  {
    id: 'bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    userId: null,
    nombre: 'Visitante Anónimo',
    correo: 'visitante@gmail.com',
    asunto: 'Consulta general',
    mensaje: '¿Aceptan devoluciones?',
    estado: 'CERRADO',
    creadoEn: '2026-04-09T12:00:00Z',
    actualizadoEn: '2026-04-10T09:00:00Z',
  },
];

const renderAdminPage = (initialEntry = '/admin') => render(
  <MemoryRouter initialEntries={[initialEntry]}>
    <Routes>
      <Route path="/admin/*" element={<AdminPage />} />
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

    listarPedidos.mockResolvedValue({
      content: mockOrders,
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
    obtenerPedido.mockResolvedValue(mockOrders[0]);

    listarMensajes.mockResolvedValue({
      content: mockMessages,
      page: 0,
      size: 20,
      totalElements: 2,
      totalPages: 1,
    });
    obtenerMensaje.mockResolvedValue(mockMessages[0]);
    actualizarEstadoMensaje.mockResolvedValue({
      ...mockMessages[0],
      estado: 'LEIDO',
    });
    eliminarMensaje.mockResolvedValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra los 3 botones de navegación, la tabla de catálogo y permite cerrar sesión', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    expect(await screen.findByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('admin-test@duoc.cl')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Archivado')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Secciones de administración' });
    expect(within(nav).getByRole('link', { name: /Gestión de catálogo/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /Gestión pedidos/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /Gestión contacto/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(await screen.findByText('Login Redirigido')).toBeInTheDocument();
  });

  it('permite filtrar el catálogo por estado (Activos / Archivados)', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText('Elden Ring');
    await user.click(screen.getByRole('button', { name: 'Archivados' }));

    expect(listar).toHaveBeenCalledWith('ARCHIVED');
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

  it('navega a Gestión pedidos, muestra los pedidos, detecta descuento y abre el detalle', async () => {
    const user = userEvent.setup();
    renderAdminPage();

    await screen.findByText('Elden Ring');
    await user.click(screen.getByRole('link', { name: /Gestión pedidos/i }));

    expect(await screen.findByRole('heading', { name: 'Gestión pedidos' })).toBeInTheDocument();
    expect(await screen.findByText('#11111111')).toBeInTheDocument();
    expect(screen.getByText('Con cupón')).toBeInTheDocument();
    expect(screen.getByText('REGISTRADO_SIN_PAGO')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver detalle' }));
    expect(obtenerPedido).toHaveBeenCalledWith('11111111-2222-4333-8444-555555555555');

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Elden Ring');
    expect(dialog).toHaveTextContent('Descuento aplicado (cupón)');
    expect(dialog).toHaveTextContent('11111111-2222-4333-8444-555555555555');
  });

  it('en Gestión pedidos permite buscar por ID exacto y valida rango de fechas inválido', async () => {
    const user = userEvent.setup();
    renderAdminPage('/admin/pedidos');

    await screen.findByText('#11111111');

    await user.type(screen.getByLabelText('Desde'), '2026-05-10');
    await user.type(screen.getByLabelText('Hasta'), '2026-05-01');
    await user.click(screen.getByRole('button', { name: 'Filtrar' }));

    expect(screen.getByRole('alert')).toHaveTextContent("La fecha 'Desde' debe ser anterior o igual a 'Hasta'.");

    await user.type(screen.getByLabelText('Buscar por ID exacto'), '11111111-2222-4333-8444-555555555555');
    await user.click(screen.getByRole('button', { name: 'Buscar ID' }));

    expect(obtenerPedido).toHaveBeenCalledWith('11111111-2222-4333-8444-555555555555');
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('navega a Gestión contacto, ve mensajes sin auto-marcar leído, cambia estado manualmente y elimina con modal', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    renderAdminPage('/admin/contacto');

    expect(await screen.findByRole('heading', { name: 'Gestión contacto' })).toBeInTheDocument();
    expect(await screen.findByText('Camila Rojas')).toBeInTheDocument();
    expect(screen.getByText('Cliente registrado')).toBeInTheDocument();
    expect(screen.getByText('Visitante')).toBeInTheDocument();

    // Al abrir "Ver mensaje", NO debe cambiar estado automáticamente
    const verButtons = screen.getAllByRole('button', { name: 'Ver mensaje' });
    await user.click(verButtons[0]);

    expect(obtenerMensaje).toHaveBeenCalledWith('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');
    expect(actualizarEstadoMensaje).not.toHaveBeenCalled();

    const detailDialog = await screen.findByRole('dialog');
    expect(detailDialog).toHaveTextContent('¿cuánto demora en llegar el código del juego?');
    expect(within(detailDialog).getByRole('link', { name: /Responder por correo/i }))
      .toHaveAttribute('href', expect.stringContaining('mailto:camila@duoc.cl'));

    // Botón manual "Marcar como leído" dentro del modal
    await user.click(within(detailDialog).getByRole('button', { name: 'Marcar como leído' }));
    expect(actualizarEstadoMensaje).toHaveBeenCalledWith('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', 'LEIDO');

    // Cerrar modal de detalle y eliminar con modal de confirmación
    await user.click(within(detailDialog).getByRole('button', { name: 'Cerrar ventana' }));
    const deleteButtons = screen.getAllByRole('button', { name: 'Eliminar' });
    await user.click(deleteButtons[0]);

    const deleteDialog = await screen.findByRole('dialog');
    expect(deleteDialog).toHaveTextContent('Camila Rojas');
    await user.click(within(deleteDialog).getByRole('button', { name: 'Confirmar' }));

    expect(eliminarMensaje).toHaveBeenCalledWith('aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee');
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it('en Gestión contacto permite filtrar por estado', async () => {
    const user = userEvent.setup();
    renderAdminPage('/admin/contacto');

    await screen.findByText('Camila Rojas');
    await user.click(screen.getByRole('button', { name: 'Recibidos' }));

    expect(listarMensajes).toHaveBeenCalledWith(expect.objectContaining({
      page: 0,
      size: 20,
      status: 'RECIBIDO',
    }));
  });
});
