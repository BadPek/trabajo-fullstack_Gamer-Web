const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export const obtenerEmbedYoutube = (url) => {
  if (!url || typeof url !== 'string') return null;

  let parsed;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  let videoId = null;

  if (host === 'youtu.be') {
    if (segments.length === 1) {
      videoId = segments[0];
    }
  } else if (segments.length === 1 && segments[0] === 'watch') {
    videoId = parsed.searchParams.get('v');
  } else if (segments.length === 2 && (segments[0] === 'embed' || segments[0] === 'shorts')) {
    videoId = segments[1];
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    return null;
  }

  return `https://www.youtube-nocookie.com/embed/${videoId}`;
};
