import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

describe('PasswordInput', () => {
  afterEach(() => {
    cleanup();
  });

  it('inicia oculto como password y alterna a text al hacer clic en el botón de ojo', async () => {
    const user = userEvent.setup();
    render(
      <>
        <label htmlFor="pwd-test">Contraseña</label>
        <PasswordInput id="pwd-test" value="secreto123" onChange={vi.fn()} />
      </>
    );

    const input = screen.getByLabelText('Contraseña');
    const toggleButton = screen.getByRole('button', { name: 'Mostrar contraseña' });

    expect(input).toHaveAttribute('type', 'password');
    expect(toggleButton).toHaveAttribute('type', 'button');
    expect(toggleButton.querySelector('i')).toHaveClass('bi-eye');

    await user.click(toggleButton);

    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeInTheDocument();
    expect(toggleButton.querySelector('i')).toHaveClass('bi-eye-slash');

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));

    expect(input).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBeInTheDocument();
  });

  it('no envía el formulario contenedor al alternar visibilidad', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event) => event.preventDefault());

    render(
      <form onSubmit={onSubmit}>
        <label htmlFor="pwd-form">Contraseña</label>
        <PasswordInput id="pwd-form" value="clave123" onChange={vi.fn()} />
      </form>
    );

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(onSubmit).not.toHaveBeenCalled();
  });
});
