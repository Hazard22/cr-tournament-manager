import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { accion, torneo_id = 1, nombre_real, nickname, registro_abierto } = req.body;
  const esAdmin = verificarAdmin(req);

  try {
    const pool = getPool();

    // Acción 1 (Solo Admin): Abrir o cerrar el registro público
    if (accion === 'toggle_registro') {
      if (!esAdmin) return res.status(401).json({ error: 'No autorizado' });

      await pool.query(
        'UPDATE torneos SET registro_abierto = ? WHERE id = ?',
        [registro_abierto ? 1 : 0, torneo_id]
      );
      return res.status(200).json({ ok: true, registro_abierto: Boolean(registro_abierto) });
    }

    // Acción 2: Registrar jugador (Público si está abierto, o Admin siempre)
    const [[torneo]] = await pool.query('SELECT * FROM torneos WHERE id = ?', [torneo_id]);
    if (!torneo) return res.status(404).json({ error: 'Torneo no encontrado' });

    if (!torneo.registro_abierto && !esAdmin) {
      return res.status(403).json({ error: 'Las inscripciones para este torneo están cerradas.' });
    }

    if (!nombre_real?.trim() || !nickname?.trim()) {
      return res.status(400).json({ error: 'Nombre y Nickname son obligatorios.' });
    }

    const nickLimpio = nickname.trim();
    const nombreLimpio = nombre_real.trim();

    // Buscar si el jugador ya existe en el catálogo global o crearlo
    let [[jugador]] = await pool.query(
      'SELECT id FROM jugadores WHERE LOWER(nickname) = LOWER(?)',
      [nickLimpio]
    );

    let jugadorId;
    if (jugador) {
      jugadorId = jugador.id;
    } else {
      const [insertRes] = await pool.query(
        'INSERT INTO jugadores (nombre_real, nickname) VALUES (?, ?)',
        [nombreLimpio, nickLimpio]
      );
      jugadorId = insertRes.insertId;
    }

    // Inscribir al torneo (ignora duplicados si ya estaba dentro)
    await pool.query(
      'INSERT IGNORE INTO torneo_jugadores (torneo_id, jugador_id) VALUES (?, ?)',
      [torneo_id, jugadorId]
    );

    return res.status(200).json({ ok: true, jugador_id: jugadorId, mensaje: '¡Jugador registrado!' });
  } catch (error) {
    console.error('Error en /api/inscripcion:', error);
    return res.status(500).json({ error: error.message });
  }
}