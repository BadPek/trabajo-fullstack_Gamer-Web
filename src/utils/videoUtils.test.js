import { describe, expect, it } from 'vitest';
import { obtenerEmbedYoutube } from './videoUtils';

describe('videoUtils - obtenerEmbedYoutube', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://youtube.com/watch?v=E3Huy2cdih0&t=30s', 'https://www.youtube-nocookie.com/embed/E3Huy2cdih0'],
    ['https://m.youtube.com/watch?v=abC123_-xyz', 'https://www.youtube-nocookie.com/embed/abC123_-xyz'],
    ['https://youtu.be/dQw4w9WgXcQ?si=tracking123', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ])('convierte URL válida de YouTube %s a embed nocookie', (input, expected) => {
    expect(obtenerEmbedYoutube(input)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    '',
    'src/videos/baldurs.webm',
    'https://cdn.akamai.steamstatic.com/steam/apps/256805177/movie480_vp9.webm',
    'https://vimeo.com/123456789',
    'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
    'https://notyoutube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=corto123',
    'https://www.youtube.com/watch?v=demasiadoLargo123',
    'https://www.youtube.com/watch?v=abc$%^12345',
    'https://www.youtube.com/channel/UC12345678901',
    'https://youtu.be/dQw4w9WgXcQ/extra',
    'javascript:alert(1)',
  ])('devuelve null para URL inválida o de otro host: %s', (input) => {
    expect(obtenerEmbedYoutube(input)).toBeNull();
  });
});
