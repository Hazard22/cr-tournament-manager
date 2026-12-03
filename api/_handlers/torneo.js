import { getPool } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const pool = getPool();
    const torneoIdParam = req.query.id ? Number(req.query.id) : null;

    const [[torneo]] = torneoIdParam
    ? await pool.query(`
        SELECT t.*, t.estado AS estado_id, te.estado AS estado, te.estado_descripcion
        FROM torneos t
        LEFT JOIN torneos_estados te ON te.id = t.estado
        WHERE t.id = ?
      `, [torneoIdParam])
    : await pool.query(`
        SELECT t.*, t.estado AS estado_id, te.estado AS estado, te.estado_descripcion
        FROM torneos t
        LEFT JOIN torneos_estados te ON te.id = t.estado
        ORDER BY t.id DESC LIMIT 1
      `);

    if (!torneo) {
    return res.status(404).json({ error: 'Torneo no encontrado' });
    }

    const torneoId = torneo.id;
    
    // 2. Tabla de posiciones calculada dinámicamente desde la fase de LIGA
    const [tabla] = await pool.query(`
      SELECT
        j.id,
        j.nombre_real,
        j.nickname,
        COUNT(p.id) AS PJ,
        COALESCE(SUM(CASE WHEN p.ganador_id = j.id THEN 1 ELSE 0 END), 0) AS PG,
        COALESCE(SUM(CASE WHEN p.ganador_id IS NOT NULL AND p.ganador_id != j.id THEN 1 ELSE 0 END), 0) AS PP,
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
            WHEN p.jugador1_id = j.id THEN COALESCE(p.set1_j2_coronas, 0) + COALESCE(p.set2_j2_coronas, 0) + COALESCE(p.set3_j2_coronas, 0)
            WHEN p.jugador2_id = j.id THEN COALESCE(p.set1_j1_coronas, 0) + COALESCE(p.set2_j1_coronas, 0) + COALESCE(p.set3_j1_coronas, 0)
            ELSE 0
          END
        ), 0) AS CC,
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
      GROUP BY j.id, j.nombre_real, j.nickname
      ORDER BY PTS DESC, SG DESC, DC DESC, CF DESC, PG DESC, j.nickname ASC
    `, [torneoId, torneoId]);

    // 3. Fases y rondas
    const [rondas] = await pool.query(
      'SELECT * FROM fases_rondas WHERE torneo_id = ? ORDER BY numero_ronda ASC',
      [torneoId]
    );

    // 4. Partidos con nombres de jugadores
    const [partidos] = await pool.query(`
      SELECT 
        p.*,
        j1.nickname AS j1_nick, j1.nombre_real AS j1_nombre,
        j2.nickname AS j2_nick, j2.nombre_real AS j2_nombre,
        g.nickname AS ganador_nick
      FROM partidos p
      LEFT JOIN jugadores j1 ON j1.id = p.jugador1_id
      LEFT JOIN jugadores j2 ON j2.id = p.jugador2_id
      LEFT JOIN jugadores g ON g.id = p.ganador_id
      WHERE p.torneo_id = ?
      ORDER BY p.ronda_id ASC, p.id ASC
    `, [torneoId]);

    const [torneosLista] = await pool.query(`
      SELECT t.id, t.nombre, t.formato, t.estado AS estado_id, te.estado AS estado, te.estado_descripcion, t.creado_en, YEAR(t.creado_en) AS anio
      FROM torneos t
      LEFT JOIN torneos_estados te ON te.id = t.estado
      ORDER BY t.creado_en DESC, t.id DESC
    `);

    return res.status(200).json({ torneo, torneosLista, tabla, rondas, partidos });
  } catch (error) {
    console.error('Error en /api/torneo:', error);
    return res.status(500).json({ error: 'Error conectando con la base de datos', detalle: error.message });
  }
}