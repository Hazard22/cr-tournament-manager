import { getPool } from '../_db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const pool = getPool();

    const [torneos] = await pool.query(`
      SELECT
        t.id,
        t.nombre,
        t.formato,
        t.tiene_repechaje,
        t.partido_tercer_lugar,
        t.registro_abierto,
        t.slug_registro,
        t.estado AS estado_id,
        te.estado AS estado,
        te.estado_descripcion,
        t.creado_en,
        YEAR(t.creado_en) AS anio,
        (SELECT COUNT(*) FROM torneo_jugadores tj WHERE tj.torneo_id = t.id) AS total_jugadores,
        (SELECT COUNT(*) FROM partidos p WHERE p.torneo_id = t.id) AS total_partidos,
        (SELECT COUNT(*) FROM partidos p WHERE p.torneo_id = t.id AND p.estado = 'JUGADO') AS partidos_jugados
      FROM torneos t
      LEFT JOIN torneos_estados te ON te.id = t.estado
      ORDER BY t.creado_en DESC, t.id DESC
    `);

    return res.status(200).json({ torneos });
  } catch (error) {
    console.error('Error en /api/torneos:', error);
    return res.status(500).json({ error: 'Error cargando lista de torneos', detalle: error.message });
  }
}
