import { cleanup, render, screen, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listarJuegos } from '@/services/catalogoApi';
import { CatalogPage } from './CatalogPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(() => ({ usuario: null, cargando: false })),
}));

vi.mock('@/services/catalogoApi', () => ({
  listarJuegos: vi.fn(),
}));

const mockJuegos = [
  {
    id: 'a5000000-0000-4000-8000-000000000001',
    titulo: 'Elden Ring',
    precio: 59990,
    categoria: 'Action RPG / Fantasía Oscura',
    imagen: 'src/img/elden_ring.jpg',
    descripcion_corta: 'Álzate, Sinluz.',
  },
  {
    id: 'a5000000-0000-4000-8000-000000000002',
    titulo: 'Cyberpunk 2077',
    precio: 49990,
    categoria: 'RPG / Mundo Abierto Futurista',
    imagen: 'src/img/cyberpunk2077.jpeg',
    descripcion_corta: 'Night City te espera.',
  },
];

describe('CatalogPage', () => {
  beforeEach(() => {
    listarJuegos.mockResolvedValue(mockJuegos);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra Cargando... mientras llega la respuesta', () => {
    listarJuegos.mockReturnValue(new Promise(() => {}));

    render(
      <BrowserRouter>
        <CatalogPage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra la cantidad total de juegos y las tarjetas del catálogo', async () => {
    render(
      <BrowserRouter>
        <CatalogPage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    const catalog = await screen.findByRole('list', { name: 'Catálogo de videojuegos' });
    expect(screen.getByText(`${mockJuegos.length} Juegos Disponibles`)).toBeInTheDocument();
    expect(within(catalog).getAllByRole('listitem')).toHaveLength(mockJuegos.length);
  });

  it('presenta las categorías declaradas para los juegos', async () => {
    render(
      <BrowserRouter>
        <CatalogPage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    const catalog = await screen.findByRole('list', { name: 'Catálogo de videojuegos' });
    [...new Set(mockJuegos.map((game) => game.categoria))].forEach((category) => {
      expect(within(catalog).getAllByText(category).length).toBeGreaterThan(0);
    });
  });

  it('muestra un aviso si falla la carga del catálogo', async () => {
    listarJuegos.mockRejectedValue(new Error('API down'));

    render(
      <BrowserRouter>
        <CatalogPage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    expect(await screen.findByText('No se pudo cargar el catálogo. Intenta más tarde.')).toBeInTheDocument();
  });
});
