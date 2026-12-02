import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const { torneo_id = 1 } = req.body;

  try {
    const pool = getPool();

    const [[torneo]] = await pool.query('SELECT * FROM torneos WHERE id = ?', [torneo_id]);
    if (!torneo) {
      return res.status(404).json({ error: 'Torneo no encontrado' });
    }

    if (torneo.formato !== 'MIXTO') {
      return res.status(400).json({ error: 'Este torneo no tiene fase de liga previa a eliminatorias' });
    }

    // Obtener clasificación ordenada con el criterio oficial de desempate (incluyendo coronas)
    const [clasificacion] = await pool.query(`
      SELECT
        j.id,
        j.nickname,
        COALESCE(SUM(CASE WHEN p.ganador_id = j.id THEN 1 ELSE 0 END), 0) AS PG,
        COALESCE(SUM(
          (CASE WHEN p.set1_ganador_id = j.id THEN 1 ELSE 0 END) +
          (CASE WHEN p.set2_ganador_id = j.id THEN 1 ELSE 0 END) +
          (CASE WHEN p.set3_ganador_id = j.id THEN 1 ELSE 0 END)
        ), 0) AS SG,
        COALESCE(SUM(
          CASE
            WHEN p.jugador1_id = j.id THEN COALESCE(p.set1_j1_coronas, 0) + COALESCE(p.set2_j1_coronas, 0) + COALESCE(p.set3_j1_coronas, 0)
            WHEN p.jugador2_id = j.id THEN COALESCE(p.set1_j2_coronas, 0) + COALESCE(p.set2_j2_coronas, 0) + COALESCE(p.set3_j2_coronas, 0)
            ELSE 0
          END
        ), 0) AS CF,
        COALESCE(SUM(
          CASE
            WHEN p.jugador1_id = j.id THEN
              (COALESCE(p.set1_j1_coronas, 0) + COALESCE(p.set2_j1_coronas, 0) + COALESCE(p.set3_j1_coronas, 0)) -
              (COALESCE(p.set1_j2_coronas, 0) + COALESCE(p.set2_j2_coronas, 0) + COALESCE(p.set3_j2_coronas, 0))
            WHEN p.jugador2_id = j.id THEN
              (COALESCE(p.set1_j2_coronas, 0) + COALESCE(p.set2_j2_coronas, 0) + COALESCE(p.set3_j2_coronas, 0)) -
              (COALESCE(p.set1_j1_coronas, 0) + COALESCE(p.set2_j1_coronas, 0) + COALESCE(p.set3_j1_coronas, 0))
            ELSE 0
          END
        ), 0) AS DC,
        COALESCE(SUM(
          CASE
            WHEN p.jugador1_id = j.id THEN COALESCE(p.pts_j1, 0)
            WHEN p.jugador2_id = j.id THEN COALESCE(p.pts_j2, 0)
            ELSE 0
          END
        ), 0) AS PTS
      FROM torneo_jugadores tj
      INNER JOIN jugadores j ON j.id = tj.jugador_id
      LEFT JOIN partidos p ON p.torneo_id = tj.torneo_id
        AND p.estado = 'JUGADO'
        AND (p.jugador1_id = j.id OR p.jugador2_id = j.id)
        AND p.ronda_id IN (SELECT id FROM fases_rondas WHERE torneo_id = ? AND tipo_fase = 'LIGA')
      WHERE tj.torneo_id = ?
      GROUP BY j.id, j.nickname
      ORDER BY PTS DESC, SG DESC, DC DESC, CF DESC, PG DESC, j.nickname ASC
    `, [torneo_id, torneo_id]);

    const minimoJugadores = torneo.tiene_repechaje ? 10 : 8;
    if (clasificacion.length < minimoJugadores) {
      return res.status(400).json({
        error: `Se necesitan al menos ${minimoJugadores} jugadores para armar las llaves`
      });
    }

    // Asignar sembrados del 1° al 10° (índice 0 = 1° lugar)
    const seed = (pos) => clasificacion[pos - 1]?.id || null;

    if (torneo.tiene_repechaje) {
      // Repechaje: 8° vs 9° y 7° vs 10°
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'REP_8_9' AND estado = 'PENDIENTE'`,
        [seed(8), seed(9), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'REP_7_10' AND estado = 'PENDIENTE'`,
        [seed(7), seed(10), torneo_id]
      );

      // Cuartos (1° y 2° esperan al ganador del repechaje en jugador2_id)
      await pool.query(
        `UPDATE partidos SET jugador1_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF1' AND estado = 'PENDIENTE'`,
        [seed(1), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF2' AND estado = 'PENDIENTE'`,
        [seed(2), torneo_id]
      );
    } else {
      // Sin repechaje: 1° vs 8° y 2° vs 7° directo en Cuartos
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF1' AND estado = 'PENDIENTE'`,
        [seed(1), seed(8), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF2' AND estado = 'PENDIENTE'`,
        [seed(2), seed(7), torneo_id]
      );
    }

    // QF3 (3° vs 6°) y QF4 (4° vs 5°) siempre son directos
    await pool.query(
      `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF3' AND estado = 'PENDIENTE'`,
      [seed(3), seed(6), torneo_id]
    );
    await pool.query(
      `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF4' AND estado = 'PENDIENTE'`,
      [seed(4), seed(5), torneo_id]
    );

    return res.status(200).json({
      ok: true,
      mensaje: 'Cruces actualizados según la tabla (PTS, Sets y Coronas)'
    });
  } catch (error) {
    console.error('Error en /api/avanzar-fase:', error);
    return res.status(500).json({ error: error.message });
  }
}