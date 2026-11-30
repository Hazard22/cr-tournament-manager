const CR_BASE_URL = 'https://proxy.royaleapi.dev/v1';

export function normalizarTag(tagRaw) {
  if (!tagRaw) return '';
  let limpio = String(tagRaw).trim().toUpperCase().replace(/O/g, '0');
  if (!limpio.startsWith('#')) {
    limpio = '#' + limpio;
  }
  return limpio;
}

export async function consultarClashRoyale(endpoint) {
  const token = process.env.CRT_CR_API_TOKEN; 
  if (!token) {
    throw new Error('Falta configurar CRT_CR_API_TOKEN en las variables de entorno');
  }
  const url = `${CR_BASE_URL}${endpoint}`;

  console.log(url);
  

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    }
  });

  const data = await res.json();
  console.log(data);

  if (res.status === 404) {
    throw new Error('Jugador o recurso no encontrado en Clash Royale (verifica el Tag)');
  }
  if (res.status === 403) {
    throw new Error('Token de API rechazado (verifica CRT_CR_API_TOKEN y la IP 45.79.218.79)');
  }
  if (!res.ok) {
    throw new Error(`Error de API Clash Royale (${res.status})`);
  }

  return data;
}

export async function obtenerPerfilJugador(tagRaw) {
  const tag = normalizarTag(tagRaw);
  const encodedTag = encodeURIComponent(tag);
  const data = await consultarClashRoyale(`/players/${encodedTag}`);

  return data;
}

export async function obtenerBattlelogJugador(tagRaw) {
  const tag = normalizarTag(tagRaw);
  const encodedTag = encodeURIComponent(tag);
  const data = await consultarClashRoyale(`/players/${encodedTag}/battlelog`);

  return Array.isArray(data) ? data : [];
}