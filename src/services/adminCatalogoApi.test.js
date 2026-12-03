import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, refrescar } from './authApi';
import {
  actualizar,
  archivar,
  crear,
  listar,
  obtener,
  reactivar,
  subirFoto,
} from './adminCatalogoApi';

vi.mock('./authApi', () => ({
  getAccessToken: vi.fn(),
  refrescar: vi.fn(),
}));

describe('adminCatalogoApi', () => {
  beforeEach(() => {
    getAccessToken.mockReturnValue('token-inicial');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('envía Authorization Bearer en listar y devuelve content', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ content: [{ id: '1', status: 'ACTIVE' }] }),
    });

    const result = await listar();

    expect(result).toEqual([{ id: '1', status: 'ACTIVE' }]);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/products?size=100',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer token-inicial' }),
      })
    );
  });

  it('envía el parámetro status en listar cuando se indica un filtro', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ content: [{ id: '2', status: 'ARCHIVED' }] }),
    });

    const result = await listar('ARCHIVED');

    expect(result).toEqual([{ id: '2', status: 'ARCHIVED' }]);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/products?size=100&status=ARCHIVED',
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('refresca una vez y reintenta cuando la API responde 401', async () => {
    getAccessToken
      .mockReturnValueOnce('token-vencido')
      .mockReturnValueOnce('token-nuevo');
    refrescar.mockResolvedValue({ accessToken: 'token-nuevo' });

    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => '',
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'g-1', titulo: 'Juego' }),
      });

    const data = await obtener('g-1');

    expect(refrescar).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo');
    expect(data).toEqual({ id: 'g-1', titulo: 'Juego' });
  });

  it('soporta crear, actualizar, archivar y reactivar con las rutas y métodos correctos', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    });

    await crear({ titulo: 'Nuevo' });
    await actualizar('abc', { titulo: 'Editado' });
    await archivar('abc');
    await reactivar('abc');

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8080/api/v1/admin/products',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ titulo: 'Nuevo' }) })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8080/api/v1/admin/products/abc',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ titulo: 'Editado' }) })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      'http://localhost:8080/api/v1/admin/products/abc',
      expect.objectContaining({ method: 'DELETE' })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      4,
      'http://localhost:8080/api/v1/admin/products/abc/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
  });

  it('subirFoto envía FormData con campo file sin Content-Type manual y devuelve ruta', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      text: async () => JSON.stringify({ ruta: 'media/foto-1.png' }),
    });

    const file = new File(['abc'], 'foto.png', { type: 'image/png' });
    const ruta = await subirFoto(file);

    expect(ruta).toBe('media/foto-1.png');
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/admin/products/media');
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.body.get('file')).toBe(file);
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers.Authorization).toBe('Bearer token-inicial');
  });

  it('propaga fieldErrors en respuestas 400', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({
        detail: 'Campos inválidos',
        fieldErrors: [{ field: 'titulo', message: 'Título inválido' }],
      }),
    });

    await expect(crear({})).rejects.toMatchObject({
      status: 400,
      fieldErrors: [{ field: 'titulo', message: 'Título inválido' }],
    });
  });
});
