export async function apiRequest(url, { method = 'GET', body, adminPin, headers = {} } = {}) {
  const finalHeaders = { ...headers };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (adminPin) {
    finalHeaders['x-admin-pin'] = adminPin;
  }

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Error en la petición (${res.status})`);
  }

  return data;
}

export function apiGet(url, adminPin) {
  return apiRequest(url, { method: 'GET', adminPin });
}

export function apiPost(url, body, adminPin) {
  return apiRequest(url, { method: 'POST', body, adminPin });
}

export function apiPut(url, body, adminPin) {
  return apiRequest(url, { method: 'PUT', body, adminPin });
}
