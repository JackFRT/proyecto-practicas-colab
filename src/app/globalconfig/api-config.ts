/**
 * Configuración centralizada de la URL del Backend e Imágenes (Cloudinary + rutas anteriores).
 * - En entorno local o Cloudflare Pages utiliza https://backend-museo-production.up.railway.app
 */
export const RAILWAY_BACKEND_URL = 'https://backend-museo-production.up.railway.app';

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const customUrl = (window as any).__API_BASE_URL__ || localStorage.getItem('API_URL_RAILWAY');
    if (customUrl) {
      return String(customUrl).replace(/\/+$/, '');
    }
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return RAILWAY_BACKEND_URL;
    }
  }
  return RAILWAY_BACKEND_URL;
}

/**
 * Resuelve cualquier ruta de imagen:
 * - Si empieza con "http" (ej. https://res.cloudinary.com/...), la devuelve tal cual.
 * - Si es un asset local ("/assets/...", "assets/...") o vista previa base64 ("data:"), la devuelve tal cual.
 * - Si empieza con "/" (ej. "/uploads/..."), le antepone el dominio del backend.
 * - Si es solo un nombre de archivo antiguo en BD, construye la ruta hacia /api/archivos/images/<carpeta>/<archivo>.
 */
export function obtenerUrlImagen(
  ruta: any,
  carpetaFallback: string = 'cactus',
  placeholder: string = '/assets/images/museo/logo-cafe.png'
): string {
  if (!ruta) return placeholder;

  const valor = typeof ruta === 'string'
    ? ruta.trim()
    : String(ruta.ruta_imagen || ruta.rutaImagen || ruta.imagen_url || ruta.imagenUrl || '').trim();

  if (!valor) return placeholder;

  if (
    valor.startsWith('http://') ||
    valor.startsWith('https://') ||
    valor.startsWith('/assets/') ||
    valor.startsWith('assets/') ||
    valor.startsWith('data:')
  ) {
    return valor;
  }

  const base = getApiBaseUrl();

  if (valor.startsWith('/')) {
    return `${base}${valor}`;
  }

  if (valor.startsWith('images/') || valor.startsWith('uploads/')) {
    return `${base}/api/archivos/${valor}`;
  }

  const nombreLimpio = valor.split('\\').pop()?.split('/').pop() || valor;
  const carpeta = carpetaFallback === 'noticias' ? 'news' : (carpetaFallback || 'cactus');
  return `${base}/api/archivos/images/${carpeta}/${nombreLimpio}`;
}
