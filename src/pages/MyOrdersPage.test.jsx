import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientRoute } from '@/components/templates/ClientRoute/ClientRoute';
import { useSesion } from '@/context/SesionContext';
import { misPedidos } from '@/services/pedidoApi';
import { MyOrdersPage } from './MyOrdersPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

vi.mock('@/services/pedidoApi', () => ({
  misPedidos: vi.fn(),
}));

const renderOrdersWithGuard = () => render(
  <MemoryRouter initialEntries={['/mis-pedidos']}>
    <Routes>
      <Route path="/login" element={<h1>Pantalla Login</h1>} />
      <Route path="/mis-pedidos" element={<ClientRoute><MyOrdersPage /></ClientRoute>} />
    </Routes>
  </MemoryRouter>
);

describe('MyOrdersPage y ClientRoute', () => {
  beforeEach(() => {
    useSesion.mockReturnValue({
      usuario: { id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });
    misPedidos.mockResolvedValue({
      content: [
        {
          id: '1f9450b2-b12e-4860-b50a-dd3797728232',
          estado: 'CREADO',
          moneda: 'CLP',
          total: 107982,
          creadoEn: '2026-12-03T01:00:00Z',
          items: [
            {
              productoId: 'p-1',
              nombreProducto: 'Elden Ring',
              cantidad: 2,
              precioUnitario: 59990,
              subtotal: 119980,
            },
          ],
        },
      ],
      page: 0,
      size: 20,
      totalElements: 1,
      totalPages: 1,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('redirige a /login cuando no hay sesión', () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });
    renderOrdersWithGuard();

    expect(screen.getByRole('heading', { name: 'Pantalla Login' })).toBeInTheDocument();
    expect(misPedidos).not.toHaveBeenCalled();
  });

  it('lista los pedidos del cliente con número corto, estado, total e items', async () => {
    renderOrdersWithGuard();

    expect(await screen.findByRole('heading', { name: 'Pedido N° 1f9450b2' })).toBeInTheDocument();
    expect(screen.getByText('CREADO')).toBeInTheDocument();
    expect(screen.getByText('$107.982')).toBeInTheDocument();
    expect(screen.getByText('Elden Ring')).toBeInTheDocument();
    expect(misPedidos).toHaveBeenCalledWith(20);
  });

  it('muestra aviso cuando el cliente aún no tiene pedidos', async () => {
    misPedidos.mockResolvedValue({ content: [], page: 0, size: 20, totalElements: 0, totalPages: 0 });
    renderOrdersWithGuard();

    expect(await screen.findByText(/Aún no tienes pedidos registrados/)).toBeInTheDocument();
  });
});
