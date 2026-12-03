import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSesion } from '@/context/SesionContext';
import { ProductCard } from './ProductCard';

vi.mock('@/context/SesionContext', () => ({
  useSesion: vi.fn(),
}));

const mockProduct = {
  id: 'a5000000-0000-4000-8000-000000000001',
  titulo: 'Elden Ring',
  categoria: 'Action RPG',
  precio: 59990,
  imagen: 'src/img/elden_ring.jpg',
  descripcionCorta: 'Un épico juego de rol de acción.',
};

const LoginProbe = () => {
  const location = useLocation();
  return (
    <div>
      <h1>Login Destino</h1>
      <p data-testid="login-msg">{location.state?.mensaje}</p>
      <p data-testid="login-from">{location.state?.from}</p>
    </div>
  );
};

describe('ProductCard Component', () => {
  beforeEach(() => {
    useSesion.mockReturnValue({
      usuario: { id: 'u-1', nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' },
      cargando: false,
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('debe mostrar el título, la categoría y el precio formateado en CLP', () => {
    render(
      <MemoryRouter>
        <ProductCard {...mockProduct} onAddToCart={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('Action RPG')).toBeInTheDocument();
    expect(screen.getByText('$59.990')).toBeInTheDocument();
  });

  it('debe ejecutar la función onAddToCart con los datos del producto al hacer clic con sesión CLIENTE', async () => {
    const handleAddToCart = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProductCard {...mockProduct} onAddToCart={handleAddToCart} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /agregar al carrito/i }));

    expect(handleAddToCart).toHaveBeenCalledWith({
      id: mockProduct.id,
      titulo: 'Elden Ring',
      categoria: 'Action RPG',
      precio: 59990,
      imagen: 'src/img/elden_ring.jpg',
    });
    expect(await screen.findByRole('button', { name: /¡Añadido!/i })).toBeInTheDocument();
  });

  it('no muestra ¡Añadido! si onAddToCart devuelve false y muestra error si falla', async () => {
    const handleAddToCart = vi.fn()
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error('Stock máximo excedido'));
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProductCard {...mockProduct} onAddToCart={handleAddToCart} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /agregar al carrito/i }));
    expect(screen.queryByRole('button', { name: /¡Añadido!/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /agregar al carrito/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Stock máximo excedido');
    expect(screen.queryByRole('button', { name: /¡Añadido!/i })).not.toBeInTheDocument();
  });

  it('redirige a /login con state.from y mensaje cuando se agrega sin sesión', async () => {
    useSesion.mockReturnValue({ usuario: null, cargando: false });
    const handleAddToCart = vi.fn();
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/productos']}>
        <Routes>
          <Route path="/productos" element={<ProductCard {...mockProduct} onAddToCart={handleAddToCart} />} />
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /agregar al carrito/i }));

    expect(handleAddToCart).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Login Destino' })).toBeInTheDocument();
    expect(screen.getByTestId('login-msg')).toHaveTextContent('Inicia sesión para usar el carrito');
    expect(screen.getByTestId('login-from')).toHaveTextContent('/productos');
  });
});
