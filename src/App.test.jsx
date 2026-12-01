import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { dismissStorageWarning } from '@/utils/sessionStorageUtils';

vi.mock('@/services/catalogoApi', () => ({
  listarJuegos: vi.fn(() => Promise.resolve([])),
  obtenerJuego: vi.fn(() => Promise.resolve(null)),
}));

describe('App', () => {
  afterEach(() => {
    sessionStorage.clear();
    dismissStorageWarning();
  });

  it('informa que se restableció el carrito guardado con datos dañados', async () => {
    sessionStorage.setItem('gz_carrito', '{');

    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Los datos guardados para el carrito estaban dañados y se restablecieron.'
    );
    expect(sessionStorage.getItem('gz_carrito')).toBe('[]');
  });

  it('permite cerrar el aviso de almacenamiento', async () => {
    sessionStorage.setItem('gz_carrito', '{');
    render(<App />);

    expect(await screen.findByRole('list', { name: 'Catálogo de videojuegos' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso de almacenamiento' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
