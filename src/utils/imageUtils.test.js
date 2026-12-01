import { afterEach, describe, expect, it, vi } from 'vitest';
import { getImageUrl } from './imageUtils';

describe('imageUtils', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('devuelve una cadena vacía si no recibe una ruta', () => {
    expect(getImageUrl('')).toBe('');
    expect(getImageUrl(null)).toBe('');
  });

  it('agrega una barra inicial a rutas locales relativas', () => {
    expect(getImageUrl('src/img/juego.jpg')).toBe('/src/img/juego.jpg');
  });

  it('conserva rutas locales que ya son absolutas', () => {
    expect(getImageUrl('/src/img/juego.jpg')).toBe('/src/img/juego.jpg');
  });

  it.each([
    'https://example.com/juego.jpg',
    'http://example.com/juego.jpg',
  ])('conserva URL externa %s', (url) => {
    expect(getImageUrl(url)).toBe(url);
  });

  it('resuelve rutas que empiezan con media/ usando VITE_API_URL por defecto', () => {
    expect(getImageUrl('media/portada.jpg')).toBe(
      'http://localhost:8080/api/v1/products/media/portada.jpg'
    );
  });

  it('resuelve rutas que empiezan con media/ usando VITE_API_URL configurado', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.gamerzone.cl');
    expect(getImageUrl('media/capturas/01.png')).toBe(
      'https://api.gamerzone.cl/api/v1/products/media/capturas/01.png'
    );
  });
});
