const DEFAULT_API_URL = 'http://localhost:8080';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const getApiUrl = () => (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export const formatearFecha = (fechaIso) => {
  if (!fechaIso || typeof fechaIso !== 'string') return '';
  const match = fechaIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return fechaIso;
  const [, year, month, day] = match;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex >= MESES.length) return fechaIso;
  return `${day} ${MESES[monthIndex]} ${year}`;
};

const unirLista = (valor) => {
  if (Array.isArray(valor)) return valor.filter(Boolean).join(', ');
  if (typeof valor === 'string') return valor;
  return '';
};

export const adaptarJuego = (producto) => {
  if (!producto) return null;

  const { descripcionCorta, descripcion, detalles, ...resto } = producto;
  const adapted = {
    ...resto,
    descripcion_corta: descripcionCorta ?? producto.descripcion_corta ?? '',
    acerca_de: descripcion ?? producto.acerca_de ?? '',
  };

  if (detalles) {
    const { fechaLanzamiento, modos, idiomas, ...restoDetalles } = detalles;
    adapted.detalles = {
      ...restoDetalles,
      fecha: fechaLanzamiento ? formatearFecha(fechaLanzamiento) : (detalles.fecha ?? ''),
      modos: unirLista(modos),
      idiomas: unirLista(idiomas),
    };
  }

  return adapted;
};

export const listarJuegos = async () => {
  const response = await fetch(`${getApiUrl()}/api/v1/products?size=100`);
  if (!response.ok) {
    throw new Error(`Error al listar juegos: ${response.status}`);
  }
  const data = await response.json();
  const items = Array.isArray(data?.content) ? data.content : [];
  return items.map(adaptarJuego);
};

export const obtenerJuego = async (id) => {
  const response = await fetch(`${getApiUrl()}/api/v1/products/${encodeURIComponent(id)}`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Error al obtener el juego ${id}: ${response.status}`);
  }
  const data = await response.json();
  return adaptarJuego(data);
};
