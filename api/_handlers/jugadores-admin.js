import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';
import { normalizarTag, obtenerPerfilJugador } from '../_cr-api.js';

export default async function handler(req, res) {
  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  try {
    const pool = getPool();

    if (req.method === 'GET') {
      const torneoId = Number(req.query.torneo_id);
      if (!torneoId) {
        return res.status(400).json({ error: 'Debes indicar el torneo_id' });
      }

      const [jugadores] = await pool.query(`
        SELECT
          j.id,
          j.nombre_real,
          j.nickname,
          j.player_tag,
          j.creado_en,
          tj.seed_inicial,
          tj.registrado_en,
          COUNT(p.id) AS partidos_jugados,
          COALESCE(SUM(CASE WHEN p.ganador_id = j.id THEN 1 ELSE 0 END), 0) AS victorias
        FROM torneo_jugadores tj
        INNER JOIN jugadores j ON j.id = tj.jugador_id
        LEFT JOIN partidos p ON p.torneo_id = tj.torneo_id
          AND p.estado = 'JUGADO'
          AND (p.jugador1_id = j.id OR p.jugador2_id = j.id)
        WHERE tj.torneo_id = ?
        GROUP BY j.id, j.nombre_real, j.nickname, j.player_tag, j.creado_en, tj.seed_inicial, tj.registrado_en
        ORDER BY j.nickname ASC
      `, [torneoId]);

      return res.status(200).json({ jugadores });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const { id, nombre_real, nickname, player_tag } = req.body;

      const jugadorId = Number(id);
      if (!jugadorId) {
        return res.status(400).json({ error: 'ID de jugador inválido' });
      }

      const nombreLimpio = nombre_real?.trim();
      let nickLimpio = nickname?.trim() || '';
      const tagIngresado = player_tag?.trim() || '';

      if (!nombreLimpio) {
        return res.status(400).json({ error: 'El nombre real es obligatorio' });
      }

      if (!tagIngresado && !nickLimpio) {
        return res.status(400).json({ error: 'Debes indicar un Nickname o un Player Tag' });
      }

      let tagFinal = null;
      if (tagIngresado) {
        let perfil;
        try {
          perfil = await obtenerPerfilJugador(tagIngresado);
        } catch (crError) {
          return res.status(400).json({ error: crError.message });
        }

        tagFinal = perfil?.tag || normalizarTag(tagIngresado);
        if (perfil?.name) {
          nickLimpio = perfil.name.trim();
        }
      }

      if (!nickLimpio) {
        return res.status(400).json({ error: 'No se pudo obtener un nickname válido' });
      }

      // Verificar que no exista otro jugador con el mismo nickname
      const [[duplicado]] = await pool.query(
        'SELECT id FROM jugadores WHERE LOWER(nickname) = LOWER(?) AND id != ?',
        [nickLimpio, jugadorId]
      );
      if (duplicado) {
        return res.status(400).json({ error: `Ya existe otro jugador registrado con el nickname "${nickLimpio}"` });
      }

      const [result] = await pool.query(
        'UPDATE jugadores SET nombre_real = ?, nickname = ?, player_tag = ? WHERE id = ?',
        [nombreLimpio, nickLimpio, tagFinal, jugadorId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Jugador no encontrado' });
      }

      const [[jugadorActualizado]] = await pool.query(
        'SELECT id, nombre_real, nickname, player_tag, creado_en FROM jugadores WHERE id = ?',
        [jugadorId]
      );

      return res.status(200).json({
        ok: true,
        jugador: jugadorActualizado,
        mensaje: `Jugador "${nickLimpio}" actualizado correctamente`
      });
    }

    return res.status(405).json({ error: 'Método no permitido' });
  } catch (error) {
    console.error('Error en /api/jugadores-admin:', error);
    return res.status(500).json({ error: 'Error procesando jugadores', detalle: error.message });
  }
}
