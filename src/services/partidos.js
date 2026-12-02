import { apiGet, apiPost } from './http.js';

export function guardarPartido(datos, adminPin) {
  return apiPost('/api/partido', datos, adminPin);
}

export function obtenerBattlelogPartido(partidoId, adminPin) {
  return apiGet(`/api/partido-battlelog?partido_id=${partidoId}`, adminPin);
}
