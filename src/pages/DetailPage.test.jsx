import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { obtenerJuego } from '@/services/catalogoApi';
import { DetailPage } from './DetailPage';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

vi.mock('@/services/catalogoApi', () => ({
  obtenerJuego: vi.fn(),
}));

const LoginProbe = () => {
  const location = useLocation();
  return (
    <div>
      <h1>Login Destino</h1>
      <p data-testid="detail-login-msg">{location.state?.mensaje}</p>
      <p data-testid="detail-login-from">{location.state?.from}</p>
    </div>
  );
};

const ELDEN_UUID = 'a5000000-0000-4000-8000-000000000001';
const CYBERPUNK_UUID = 'a5000000-0000-4000-8000-000000000002';

const mockEldenRing = {
  id: ELDEN_UUID,
  titulo: 'Elden Ring',
  precio: 59990,
  categoria: 'Action RPG / Fantasía Oscura',
  imagen: 'src/img/elden_ring.jpg',
  descripcion_corta: 'Álzate, Sinluz.',
  video: null,
  galeria: [
    'src/img/elden_ring.jpg',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800&fit=crop',
  ],
  acerca_de: '<p>Un vasto mundo de fantasía.</p><script>window.__xss = true;</script>',
  detalles: {
    desarrollador: 'FromSoftware Inc.',
    editor: 'Bandai Namco Entertainment',
    fecha: '25 Feb 2022',
    modos: 'Un jugador, Cooperativo en línea',
    idiomas: 'Español, Inglés',
  },
  requisitos: {
    minimos: {
      so: 'Windows 10 (64-bit)',
      procesador: 'Intel Core i5-8400',
      memoria: '12 GB de RAM',
      graficos: 'NVIDIA GeForce GTX 1060',
      directx: 'Versión 12',
      almacenamiento: '60 GB',
    },
    recomendados: {
      so: 'Windows 11 (64-bit)',
      procesador: 'Intel Core i7-8700K',
      memoria: '16 GB de RAM',
      graficos: 'NVIDIA GeForce GTX 1070',
      directx: 'Versión 12',
      almacenamiento: '60 GB SSD',
    },
  },
};

const mockCyberpunk = {
  ...mockEldenRing,
  id: CYBERPUNK_UUID,
  titulo: 'Cyberpunk 2077',
  video: 'https://cdn.akamai.steamstatic.com/steam/apps/256805177/movie480_vp9.webm',
  detalles: {
    ...mockEldenRing.detalles,
    desarrollador: 'CD PROJEKT RED',
    fecha: '10 Dic 2020',
  },
};

const renderDetailPage = (onAddToCart, path = `/detalle/${ELDEN_UUID}`) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/detalle/:id" element={<DetailPage onAddToCart={onAddToCart} />} />
      <Route path="/login" element={<LoginProbe />} />
    </Routes>
  </MemoryRouter>
);

describe('DetailPage', () => {
  beforeEach(() => {
    useSesion.mockReturnValue({
      usuario: { id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });
    obtenerJuego.mockImplementation(async (id) => {
      if (id === ELDEN_UUID) return mockEldenRing;
      if (id === CYBERPUNK_UUID) return mockCyberpunk;
      return null;
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('muestra Cargando... mientras obtiene el detalle', () => {
    obtenerJuego.mockReturnValue(new Promise(() => {}));
    renderDetailPage(vi.fn());

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra la ficha técnica, requisitos y sanitiza acerca_de usando el UUID', async () => {
    const { container } = renderDetailPage(vi.fn());

    expect(await screen.findByRole('heading', { name: 'Elden Ring' })).toBeInTheDocument();
    expect(obtenerJuego).toHaveBeenCalledWith(ELDEN_UUID);
    expect(screen.getByText('FromSoftware Inc.')).toBeInTheDocument();
    expect(screen.getByText('25 Feb 2022')).toBeInTheDocument();
    expect(screen.getByText('Un jugador, Cooperativo en línea')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Requisitos del Sistema' })).toBeInTheDocument();
    expect(screen.getByText('Un vasto mundo de fantasía.')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
  });

  it('no muestra un tráiler cuando el juego no tiene uno disponible', async () => {
    renderDetailPage(vi.fn());

    expect(await screen.findByRole('img', { name: 'Captura 1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mostrar Tráiler' })).not.toBeInTheDocument();
  });

  it('permite seleccionar una imagen de la galería', async () => {
    const user = userEvent.setup();
    renderDetailPage(vi.fn());

    await user.click(await screen.findByRole('button', { name: 'Mostrar Captura 2' }));

    expect(screen.getByRole('img', { name: 'Captura 2' })).toBeInTheDocument();
  });

  it('agrega al carrito el juego y la cantidad seleccionada y muestra ¡Añadido! solo si devuelve true', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn().mockResolvedValue(true);
    renderDetailPage(onAddToCart);

    await user.click(await screen.findByRole('button', { name: 'Aumentar cantidad' }));
    await user.click(screen.getByRole('button', { name: /Añadir al carrito/i }));

    expect(onAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({ id: ELDEN_UUID, titulo: 'Elden Ring' }),
      2
    );
    expect(await screen.findByRole('button', { name: /¡Añadido!/i })).toBeInTheDocument();
  });

  it('muestra el error bajo el botón en DetailPage si falla onAddToCart', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn().mockRejectedValue(new Error('Límite de 99 unidades'));
    renderDetailPage(onAddToCart);

    await user.click(await screen.findByRole('button', { name: /Añadir al carrito/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Límite de 99 unidades');
    expect(screen.queryByRole('button', { name: /¡Añadido!/i })).not.toBeInTheDocument();
  });

  it('permite seleccionar y visualizar el tráiler disponible', async () => {
    const user = userEvent.setup();
    renderDetailPage(vi.fn(), `/detalle/${CYBERPUNK_UUID}`);

    await user.click(await screen.findByRole('button', { name: 'Mostrar Tráiler' }));

    expect(screen.getByRole('button', { name: 'Mostrar Tráiler' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Tráiler de Cyberpunk 2077')).toBeInTheDocument();
    expect(screen.getByLabelText('Tráiler de Cyberpunk 2077').querySelector('source'))
      .toHaveAttribute('src', expect.stringContaining('steamstatic.com'));
  });

  it('permite seleccionar y visualizar un tráiler de YouTube en iframe nocookie', async () => {
    const user = userEvent.setup();
    obtenerJuego.mockResolvedValueOnce({
      ...mockEldenRing,
      video: 'https://youtu.be/E3Huy2cdih0?si=abc123',
    });

    renderDetailPage(vi.fn());

    await user.click(await screen.findByRole('button', { name: 'Mostrar Tráiler' }));

    const iframe = screen.getByTitle('Tráiler de Elden Ring');
    expect(iframe.tagName).toBe('IFRAME');
    expect(iframe).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/E3Huy2cdih0');
    expect(iframe).toHaveAttribute('allow', 'encrypted-media; picture-in-picture');
    expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(iframe).toHaveAttribute('allowfullscreen');
  });

  it('explica cuando se solicita un identificador de juego inexistente (404)', async () => {
    renderDetailPage(vi.fn(), '/detalle/00000000-0000-4000-8000-999999999999');

    expect(await screen.findByText(/No encontramos ese juego/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/productos');
  });

  it('redirige a /login con state.from y mensaje si se intenta añadir sin sesión', async () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    renderDetailPage(onAddToCart);

    await user.click(await screen.findByRole('button', { name: /Añadir al carrito/i }));

    expect(onAddToCart).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Login Destino' })).toBeInTheDocument();
    expect(screen.getByTestId('detail-login-msg')).toHaveTextContent('Inicia sesión para usar el carrito');
    expect(screen.getByTestId('detail-login-from')).toHaveTextContent(`/detalle/${ELDEN_UUID}`);
  });

  it('oculta el selector de cantidad de licencias y el botón de carrito para ADMINISTRADOR', async () => {
    useSesion.mockReturnValue({
      usuario: { id: 'admin-1', nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMINISTRADOR' },
      cargando: false,
    });
    renderDetailPage(vi.fn());

    expect(await screen.findByRole('heading', { name: 'Elden Ring' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Cantidad de licencias')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Añadir al carrito/i })).not.toBeInTheDocument();
  });

  it('muestra aviso cuando la API falla', async () => {
    obtenerJuego.mockRejectedValue(new Error('Server error'));
    renderDetailPage(vi.fn());

    expect(await screen.findByText('No se pudo cargar el catálogo. Intenta más tarde.')).toBeInTheDocument();
  });
});
