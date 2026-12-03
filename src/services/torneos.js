import { apiGet, apiPost } from './http.js';

export function listarTorneos() {
  return apiGet('/api/torneos');
}

export function obtenerTorneo(id) {
  const url = id ? `/api/torneo?id=${id}` : '/api/torneo';
  return apiGet(url);
}

export function crearTorneo(datos, adminPin) {
  return apiPost('/api/torneos-admin', { accion: 'crear_torneo', ...datos }, adminPin);
}

export function generarFixture(datos, adminPin) {
  return apiPost('/api/torneos-admin', { accion: 'generar_fixture', ...datos }, adminPin);
}

export function avanzarFase(torneoId, adminPin) {
  return apiPost('/api/avanzar-fase', { torneo_id: torneoId }, adminPin);
}

export function cancelarTorneo(torneoId, adminPin) {
  return apiPost('/api/torneos-admin', { accion: 'cancelar_torneo', torneo_id: torneoId }, adminPin);
}

export function verificarAdminPin(pin) {
  return apiPost('/api/admin-auth', { pin });
}
