import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { listarJuegos } from '@/services/catalogoApi';
import { HomePage } from './HomePage';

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
    descripcion_corta: 'Bienvenido a Night City.',
  },
];

describe('HomePage', () => {
  beforeEach(() => {
    listarJuegos.mockResolvedValue(mockJuegos);
  });

  afterEach(() => {
    cleanup();
    sessionStorage.removeItem('gz_bienvenida_cupon_mostrada');
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('muestra ofertas navegables y los juegos destacados cargados desde la API', async () => {
    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Grandes Ofertas de Temporada' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mostrar oferta 1' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Mostrar oferta 2' })).toHaveAttribute('aria-current', 'false');
    expect(screen.getByText('Destacados Gamer')).toBeInTheDocument();

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    expect(screen.getAllByTestId(/^product-card-/)).toHaveLength(mockJuegos.length);
  });

  it('muestra estado de carga mientras responde la API', () => {
    listarJuegos.mockReturnValue(new Promise(() => {}));

    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra un aviso cuando la API falla', async () => {
    listarJuegos.mockRejectedValue(new Error('Network error'));

    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    expect(await screen.findByText('No se pudo cargar el catálogo. Intenta más tarde.')).toBeInTheDocument();
  });

  it('muestra el cupón GAMER10 después de 800 ms y permite cerrarlo', async () => {
    vi.useFakeTimers();
    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByRole('dialog', { name: 'Una oferta para tu próxima partida' })).toBeInTheDocument();
    expect(screen.getByLabelText('Cupón GAMER10')).toHaveTextContent('GAMER10');
    expect(sessionStorage.getItem('gz_bienvenida_cupon_mostrada')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar promoción' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no vuelve a mostrar el modal durante la misma sesión', async () => {
    vi.useFakeTimers();
    const renderHome = () => render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );
    const firstRender = renderHome();

    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    firstRender.unmount();

    renderHome();
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cambia la oferta con los controles y los indicadores', async () => {
    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    await screen.findByRole('list', { name: 'Catálogo de videojuegos' });

    fireEvent.click(screen.getByRole('button', { name: 'Oferta siguiente' }));
    expect(screen.getByRole('heading', { name: 'Títulos Galardonados y Accesorios Pro' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mostrar oferta 2' })).toHaveAttribute('aria-current', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Oferta anterior' }));
    expect(screen.getByRole('heading', { name: 'Grandes Ofertas de Temporada' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar oferta 2' }));
    expect(screen.getByRole('heading', { name: 'Títulos Galardonados y Accesorios Pro' })).toBeInTheDocument();
  });

  it('avanza automáticamente a la oferta siguiente después de seis segundos', async () => {
    vi.useFakeTimers();
    render(
      <BrowserRouter>
        <HomePage onAddToCart={vi.fn()} />
      </BrowserRouter>
    );

    await act(async () => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.getByRole('heading', { name: 'Títulos Galardonados y Accesorios Pro' })).toBeInTheDocument();
  });
});
