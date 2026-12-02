import { apiGet, apiPost, apiPut } from './http.js';

export function listarJugadoresAdmin(torneoId, adminPin) {
  return apiGet(`/api/jugadores-admin?torneo_id=${torneoId}`, adminPin);
}

export function actualizarJugador(datos, adminPin) {
  return apiPut('/api/jugadores-admin', datos, adminPin);
}

export function inscribirJugador(datos, adminPin) {
  return apiPost('/api/inscripcion', datos, adminPin);
}

export function toggleRegistroTorneo(torneoId, registroAbierto, adminPin) {
  return apiPost(
    '/api/inscripcion',
    {
      accion: 'toggle_registro',
      torneo_id: torneoId,
      registro_abierto: registroAbierto
    },
    adminPin
  );
}
