export function formatearFecha(fechaIso, fallback = '') {
  if (!fechaIso) return fallback;
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(fechaIso));
  } catch {
    return fallback;
  }
}

export function formatearHora(fechaIso, fallback = '') {
  if (!fechaIso) return fallback;
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(fechaIso));
  } catch {
    return fallback;
  }
}
