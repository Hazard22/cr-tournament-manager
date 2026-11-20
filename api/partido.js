import { getPool } from './_db.js';
import { verificarAdmin } from './_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const {
    partido_id,
    set1_ganador_id,
    set2_ganador_id,
    set3_ganador_id,
    modo_juego,
    limpiar // true si quieres revertir un partido a PENDIENTE
  } = req.body;

  if (!partido_id) {
    return res.status(400).json({ error: 'Falta partido_id' });
  }

  try {
    const pool = getPool();

    const [[partido]] = await pool.query(`
      SELECT p.*, fr.tipo_fase
      FROM partidos p
      INNER JOIN fases_rondas fr ON fr.id = p.ronda_id
      WHERE p.id = ?
    `, [partido_id]);

    if (!partido) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }

    // Opción para resetear el partido o solo cambiar el modo de juego
    if (limpiar) {
      await pool.query(`
        UPDATE partidos
        SET set1_ganador_id = NULL, set2_ganador_id = NULL, set3_ganador_id = NULL,
            ganador_id = NULL, pts_j1 = NULL, pts_j2 = NULL,
            modo_juego = ?, estado = 'PENDIENTE'
        WHERE id = ?
      `, [modo_juego ?? partido.modo_juego, partido_id]);

      return res.status(200).json({ ok: true, mensaje: 'Partido reiniciado' });
    }

    const j1 = partido.jugador1_id;
    const j2 = partido.jugador2_id;
    const s1 = set1_ganador_id ? Number(set1_ganador_id) : null;
    const s2 = set2_ganador_id ? Number(set2_ganador_id) : null;
    const s3 = set3_ganador_id ? Number(set3_ganador_id) : null;

    // Si aún no hay ganador definido pero se editó el modo_juego
    if (!s1) {
      await pool.query(
        'UPDATE partidos SET modo_juego = ? WHERE id = ?',
        [modo_juego ?? partido.modo_juego, partido_id]
      );
      return res.status(200).json({ ok: true, mensaje: 'Modo de juego actualizado' });
    }

    let ganadorId = null;
    let perdedorId = null;
    let ptsJ1 = null;
    let ptsJ2 = null;

    if (partido.mejor_de === 1) {
      // Partido a 1 solo set (Bo1)
      ganadorId = s1;
      perdedorId = ganadorId === j1 ? j2 : j1;
      if (partido.tipo_fase === 'LIGA') {
        ptsJ1 = ganadorId === j1 ? 3 : 0;
        ptsJ2 = ganadorId === j2 ? 3 : 0;
      }
    } else {
      // Mejor de 3 (Bo3)
      const winsJ1 = [s1, s2, s3].filter(id => id === j1).length;
      const winsJ2 = [s1, s2, s3].filter(id => id === j2).length;

      if (winsJ1 < 2 && winsJ2 < 2) {
        return res.status(400).json({ error: 'En Bo3 un jugador debe ganar 2 sets' });
      }

      ganadorId = winsJ1 === 2 ? j1 : j2;
      perdedorId = ganadorId === j1 ? j2 : j1;

      if (partido.tipo_fase === 'LIGA') {
        if (winsJ1 === 2 && winsJ2 === 0) { ptsJ1 = 3; ptsJ2 = 0; }
        else if (winsJ1 === 2 && winsJ2 === 1) { ptsJ1 = 2; ptsJ2 = 1; }
        else if (winsJ2 === 2 && winsJ1 === 0) { ptsJ1 = 0; ptsJ2 = 3; }
        else if (winsJ2 === 2 && winsJ1 === 1) { ptsJ1 = 1; ptsJ2 = 2; }
      }
    }

    await pool.query(`
      UPDATE partidos
      SET set1_ganador_id = ?,
          set2_ganador_id = ?,
          set3_ganador_id = ?,
          ganador_id = ?,
          pts_j1 = ?,
          pts_j2 = ?,
          modo_juego = ?,
          estado = 'JUGADO'
      WHERE id = ?
    `, [
      s1,
      partido.mejor_de === 1 ? null : s2,
      partido.mejor_de === 1 ? null : s3,
      ganadorId,
      ptsJ1,
      ptsJ2,
      modo_juego ?? partido.modo_juego,
      partido_id
    ]);

    // Propagación automática en Repechaje y Eliminatoria
    if (partido.siguiente_partido_id && ganadorId) {
      const slotMap = {
        'REP_8_9': 'jugador2_id', // Va contra el 1ro en QF1
        'REP_7_10': 'jugador2_id', // Va contra el 2do en QF2
        'QF1': 'jugador1_id',
        'QF2': 'jugador2_id',
        'QF3': 'jugador1_id',
        'QF4': 'jugador2_id',
        'SF1': 'jugador1_id',
        'SF2': 'jugador2_id'
      };
      const columnaDestino = slotMap[partido.llave_codigo];
      if (columnaDestino) {
        await pool.query(
          `UPDATE partidos SET ${columnaDestino} = ? WHERE id = ?`,
          [ganadorId, partido.siguiente_partido_id]
        );
      }
    }

    // Si es Semifinal, enviar al perdedor al partido de 3er lugar (si existe)
    if ((partido.llave_codigo === 'SF1' || partido.llave_codigo === 'SF2') && perdedorId) {
      const col3rd = partido.llave_codigo === 'SF1' ? 'jugador1_id' : 'jugador2_id';
      await pool.query(
        `UPDATE partidos SET ${col3rd} = ? WHERE torneo_id = ? AND llave_codigo = '3RD'`,
        [perdedorId, partido.torneo_id]
      );
    }

    return res.status(200).json({ ok: true, ganador_id: ganadorId });
  } catch (error) {
    console.error('Error en /api/partido:', error);
    return res.status(500).json({ error: error.message });
  }
}