import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';
import { obtenerPerfilJugador } from '../_cr-api.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const { tag } = req.query;
      if (!tag) return res.status(400).json({ error: 'Debes enviar el parámetro tag' });

      const perfil = await obtenerPerfilJugador(tag);
      return res.status(200).json({ ok: true, perfil });
    }

    if (req.method === 'POST') {
      if (!verificarAdmin(req)) {
        return res.status(401).json({ error: 'No autorizado' });
      }

      const { jugador_id, player_tag } = req.body;
      if (!jugador_id || !player_tag) {
        return res.status(400).json({ error: 'Falta jugador_id o player_tag' });
      }

      const perfil = await obtenerPerfilJugador(player_tag);
      const pool = getPool();

      await pool.query(
        `UPDATE jugadores SET
          player_tag = ?,
          nickname = ?,
          copas = ?,
          mejor_copas = ?,
          carta_favorita_url = ?,
          perfil_actualizado_at = NOW()
        WHERE id = ?`,
        [perfil.tag, perfil.nickname, perfil.copas, perfil.mejor_copas, perfil.carta_favorita_url, jugador_id]
      );

      return res.status(200).json({
        ok: true,
        perfil,
        mensaje: `Perfil vinculado: ${perfil.nickname} (${perfil.tag}) - ${perfil.copas} copas`
      });
    }

    return res.status(405).json({ error: 'Método no permitido' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}