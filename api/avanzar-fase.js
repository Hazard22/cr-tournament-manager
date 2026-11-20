import { getPool } from './_db.js';
import { verificarAdmin } from './_auth.js';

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
    if (!torneo) return res.status(404).json({ error: 'Torneo no encontrado' });

    // Obtener clasificación actual de la liga
    const [tabla] = await pool.query(`
      SELECT 
        j.id,
        SUM(
          (CASE WHEN p.set1_ganador_id = j.id THEN 1 ELSE 0 END) +
          (CASE WHEN p.set2_ganador_id = j.id THEN 1 ELSE 0 END) +
          (CASE WHEN p.set3_ganador_id = j.id THEN 1 ELSE 0 END)
        ) AS SG,
        SUM(
          CASE 
            WHEN p.jugador1_id = j.id THEN COALESCE(p.pts_j1, 0)
            WHEN p.jugador2_id = j.id THEN COALESCE(p.pts_j2, 0)
            ELSE 0
          END
        ) AS PTS
      FROM torneo_jugadores tj
      INNER JOIN jugadores j ON j.id = tj.jugador_id
      LEFT JOIN partidos p ON p.torneo_id = tj.torneo_id 
        AND p.estado = 'JUGADO'
        AND (p.jugador1_id = j.id OR p.jugador2_id = j.id)
        AND p.ronda_id IN (SELECT id FROM fases_rondas WHERE torneo_id = ? AND tipo_fase = 'LIGA')
      WHERE tj.torneo_id = ?
      GROUP BY j.id
      ORDER BY PTS DESC, SG DESC, j.id ASC
    `, [torneo_id, torneo_id]);

    if (tabla.length < 8) {
      return res.status(400).json({ error: 'Se necesitan al menos 8 jugadores clasificados' });
    }

    const seed = (pos) => tabla[pos - 1]?.id || null;

    if (torneo.tiene_repechaje && tabla.length >= 10) {
      // Repechaje: 7mo vs 10mo y 8vo vs 9no
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'REP_7_10'`,
        [seed(7), seed(10), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'REP_8_9'`,
        [seed(8), seed(9), torneo_id]
      );
      // Cuartos: 1ro y 2do esperan ganador de repechaje; 3v6 y 4v5 ya quedan listos
      await pool.query(
        `UPDATE partidos SET jugador1_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF1'`,
        [seed(1), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF2'`,
        [seed(2), torneo_id]
      );
    } else {
      // Directo a Cuartos sin repechaje (1v8, 2v7)
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF1'`,
        [seed(1), seed(8), torneo_id]
      );
      await pool.query(
        `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF2'`,
        [seed(2), seed(7), torneo_id]
      );
    }

    // QF3 (3ro vs 6to) y QF4 (4to vs 5to) siempre entran directo
    await pool.query(
      `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF3'`,
      [seed(3), seed(6), torneo_id]
    );
    await pool.query(
      `UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE torneo_id = ? AND llave_codigo = 'QF4'`,
      [seed(4), seed(5), torneo_id]
    );

    return res.status(200).json({ ok: true, mensaje: 'Llaves pobladas según la clasificación actual' });
  } catch (error) {
    console.error('Error en /api/avanzar-fase:', error);
    return res.status(500).json({ error: error.message });
  }
}