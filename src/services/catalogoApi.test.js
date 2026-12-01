import { afterEach, describe, expect, it, vi } from 'vitest';
import { adaptarJuego, formatearFecha, listarJuegos, obtenerJuego } from './catalogoApi';

describe('catalogoApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('formatearFecha', () => {
    it('formatea fechas ISO YYYY-MM-DD sin usar new Date', () => {
      expect(formatearFecha('2022-02-25')).toBe('25 Feb 2022');
      expect(formatearFecha('2020-12-10')).toBe('10 Dic 2020');
      expect(formatearFecha('2023-08-03')).toBe('03 Ago 2023');
      expect(formatearFecha('2024-01-01')).toBe('01 Ene 2024');
    });

    it('devuelve cadena vacía si no recibe fecha y conserva formatos no ISO', () => {
      expect(formatearFecha('')).toBe('');
      expect(formatearFecha(null)).toBe('');
      expect(formatearFecha('25 Feb 2022')).toBe('25 Feb 2022');
    });
  });

  describe('adaptarJuego', () => {
    it('adapta descripcionCorta, descripcion, fechaLanzamiento, modos e idiomas al formato esperado', () => {
      const apiProduct = {
        id: 'a5000000-0000-4000-8000-000000000001',
        titulo: 'Elden Ring',
        precio: 59990,
        categoria: 'Action RPG / Fantasía Oscura',
        imagen: 'src/img/elden_ring.jpg',
        descripcionCorta: 'Descripción breve del juego.',
        descripcion: '<p>Descripción completa</p>',
        video: null,
        galeria: ['src/img/elden_ring.jpg'],
        detalles: {
          desarrollador: 'FromSoftware Inc.',
          editor: 'Bandai Namco Entertainment',
          fechaLanzamiento: '2022-02-25',
          modos: ['Un jugador', 'Cooperativo en línea', 'JcJ en línea'],
          idiomas: ['Español (interfaz y subtítulos)', 'Inglés (voces)'],
        },
        requisitos: {
          minimos: { so: 'Windows 10' },
          recomendados: { so: 'Windows 11' },
        },
      };

      const adapted = adaptarJuego(apiProduct);

      expect(adapted).toEqual({
        id: 'a5000000-0000-4000-8000-000000000001',
        titulo: 'Elden Ring',
        precio: 59990,
        categoria: 'Action RPG / Fantasía Oscura',
        imagen: 'src/img/elden_ring.jpg',
        descripcion_corta: 'Descripción breve del juego.',
        acerca_de: '<p>Descripción completa</p>',
        video: null,
        galeria: ['src/img/elden_ring.jpg'],
        detalles: {
          desarrollador: 'FromSoftware Inc.',
          editor: 'Bandai Namco Entertainment',
          fecha: '25 Feb 2022',
          modos: 'Un jugador, Cooperativo en línea, JcJ en línea',
          idiomas: 'Español (interfaz y subtítulos), Inglés (voces)',
        },
        requisitos: {
          minimos: { so: 'Windows 10' },
          recomendados: { so: 'Windows 11' },
        },
      });
    });

    it('soporta listados sin campo detalles', () => {
      const adapted = adaptarJuego({
        id: 'a5000000-0000-4000-8000-000000000004',
        titulo: 'Starfield',
        precio: 69990,
        categoria: 'Sci-Fi RPG',
        imagen: 'media/starfield.jpg',
        descripcionCorta: 'Explora la galaxia.',
      });

      expect(adapted.descripcion_corta).toBe('Explora la galaxia.');
      expect(adapted.acerca_de).toBe('');
      expect(adapted.detalles).toBeUndefined();
    });
  });

  describe('listarJuegos', () => {
    it('consulta /api/v1/products?size=100 y devuelve el contenido adaptado', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          content: [
            {
              id: 'a5000000-0000-4000-8000-000000000001',
              titulo: 'Elden Ring',
              precio: 59990,
              categoria: 'Action RPG',
              imagen: 'src/img/elden_ring.jpg',
              descripcionCorta: 'Corta',
            },
          ],
        }),
      });

      const result = await listarJuegos();

      expect(fetchSpy).toHaveBeenCalledWith('http://localhost:8080/api/v1/products?size=100');
      expect(result).toHaveLength(1);
      expect(result[0].descripcion_corta).toBe('Corta');
    });

    it('lanza error cuando la API responde con estado no exitoso', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(listarJuegos()).rejects.toThrow('Error al listar juegos: 500');
    });
  });

  describe('obtenerJuego', () => {
    it('obtiene y adapta un juego por su UUID', async () => {
      const uuid = 'a5000000-0000-4000-8000-000000000001';
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          id: uuid,
          titulo: 'Elden Ring',
          descripcionCorta: 'Corta',
          descripcion: '<p>Larga</p>',
          detalles: {
            fechaLanzamiento: '2022-02-25',
            modos: ['Un jugador'],
            idiomas: ['Español'],
          },
        }),
      });

      const juego = await obtenerJuego(uuid);

      expect(fetchSpy).toHaveBeenCalledWith(`http://localhost:8080/api/v1/products/${uuid}`);
      expect(juego.id).toBe(uuid);
      expect(juego.acerca_de).toBe('<p>Larga</p>');
      expect(juego.detalles.fecha).toBe('25 Feb 2022');
      expect(juego.detalles.modos).toBe('Un jugador');
      expect(juego.detalles.idiomas).toBe('Español');
    });

    it('devuelve null cuando la API responde 404', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 404,
      });

      const juego = await obtenerJuego('no-existe');
      expect(juego).toBeNull();
    });

    it('lanza error cuando la API responde 500', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 500,
      });

      await expect(obtenerJuego('abc')).rejects.toThrow('Error al obtener el juego abc: 500');
    });
  });
});
