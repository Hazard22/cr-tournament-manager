export function setsJugador(partido, jugadorId) {
  if (!partido || !jugadorId) return 0;
  return [
    partido.set1_ganador_id,
    partido.set2_ganador_id,
    partido.set3_ganador_id
  ].filter(id => id === jugadorId).length;
}

export function marcadorTexto(partido) {
  return `${setsJugador(partido, partido.jugador1_id)} - ${setsJugador(partido, partido.jugador2_id)}`;
}

export function detalleCoronas(partido) {
  if (!partido) return [];
  const sets = [];
  if (partido.set1_j1_coronas !== null && partido.set1_j2_coronas !== null) {
    sets.push(`${partido.set1_j1_coronas}-${partido.set1_j2_coronas}`);
  }
  if (partido.set2_j1_coronas !== null && partido.set2_j2_coronas !== null) {
    sets.push(`${partido.set2_j1_coronas}-${partido.set2_j2_coronas}`);
  }
  if (partido.set3_j1_coronas !== null && partido.set3_j2_coronas !== null) {
    sets.push(`${partido.set3_j1_coronas}-${partido.set3_j2_coronas}`);
  }
  return sets;
}