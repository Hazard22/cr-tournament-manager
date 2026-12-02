import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }
  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const {
    partido_id,
    set1_j1_coronas = null,
    set1_j2_coronas = null,
    set2_j1_coronas = null,
    set2_j2_coronas = null,
    set3_j1_coronas = null,
    set3_j2_coronas = null,
    modo_juego = '',
    limpiar = false
  } = req.body;

  try {
    const pool = getPool();
    const [[partido]] = await pool.query(
      `SELECT p.*, fr.tipo_fase
       FROM partidos p
       INNER JOIN fases_rondas fr ON fr.id = p.ronda_id
       WHERE p.id = ?`,
      [partido_id]
    );

    if (!partido) return res.status(404).json({ error: 'Partido no encontrado' });

    // Caso 1: Reiniciar partido a PENDIENTE
    if (limpiar) {
      await pool.query(
        `UPDATE partidos SET
          set1_ganador_id = NULL, set1_j1_coronas = NULL, set1_j2_coronas = NULL,
          set2_ganador_id = NULL, set2_j1_coronas = NULL, set2_j2_coronas = NULL,
          set3_ganador_id = NULL, set3_j1_coronas = NULL, set3_j2_coronas = NULL,
          ganador_id = NULL, pts_j1 = NULL, pts_j2 = NULL,
          modo_juego = ?, estado = 'PENDIENTE'
        WHERE id = ?`,
        [modo_juego || null, partido_id]
      );
      return res.status(200).json({ ok: true, mensaje: 'Partido reiniciado' });
    }

    // Helper para validar y deducir ganador de cada set según coronas
    const evaluarSet = (c1, c2, numSet) => {
      if (c1 === null || c2 === null || c1 === '' || c2 === '') return null;
      const n1 = Number(c1);
      const n2 = Number(c2);
      if (n1 < 0 || n1 > 3 || n2 < 0 || n2 > 3) {
        throw new Error(`Las coronas del Set ${numSet} deben estar entre 0 y 3`);
      }
      if (n1 === n2) {
        throw new Error(`El Set ${numSet} no puede quedar empatado (${n1}-${n2})`);
      }
      return {
        c1: n1,
        c2: n2,
        ganadorId: n1 > n2 ? partido.jugador1_id : partido.jugador2_id
      };
    };

    const s1 = evaluarSet(set1_j1_coronas, set1_j2_coronas, 1);
    const s2 = partidorEsBo1(partido) ? null : evaluarSet(set2_j1_coronas, set2_j2_coronas, 2);
    const s3 = partidorEsBo1(partido) ? null : evaluarSet(set3_j1_coronas, set3_j2_coronas, 3);

    if (!s1) {
      return res.status(400).json({ error: 'Debes capturar el marcador del Set 1' });
    }

    const sets = [s1, s2, s3].filter(Boolean);
    const winsJ1 = sets.filter(s => s.ganadorId === partido.jugador1_id).length;
    const winsJ2 = sets.filter(s => s.ganadorId === partido.jugador2_id).length;

    // Validar serie completa
    if (partido.mejor_de === 1 && winsJ1 + winsJ2 !== 1) {
      return res.status(400).json({ error: 'Partido a 1 set requiere exactamente 1 ganador' });
    }
    if (partido.mejor_de === 3 && winsJ1 < 2 && winsJ2 < 2) {
      return res.status(400).json({ error: 'En serie Bo3 un jugador debe ganar 2 sets' });
    }

    // Si alguien ganó 2-0, ignoramos cualquier dato residual del set 3
    const s3Final = (partido.mejor_de === 3 && (winsJ1 === 2 || winsJ2 === 2) && sets.length === 2) ? null : s3;

    const ganadorId = winsJ1 > winsJ2 ? partido.jugador1_id : partido.jugador2_id;
    const perdedorId = ganadorId === partido.jugador1_id ? partido.jugador2_id : partido.jugador1_id;

    // Puntos solo en fase LIGA
    let ptsJ1 = null;
    let ptsJ2 = null;
    if (partido.tipo_fase === 'LIGA') {
      if (winsJ1 === 2 && winsJ2 === 0) { ptsJ1 = 3; ptsJ2 = 0; }
      else if (winsJ1 === 2 && winsJ2 === 1) { ptsJ1 = 2; ptsJ2 = 1; }
      else if (winsJ2 === 2 && winsJ1 === 1) { ptsJ1 = 1; ptsJ2 = 2; }
      else if (winsJ2 === 2 && winsJ1 === 0) { ptsJ1 = 0; ptsJ2 = 3; }
    }

    await pool.query(
      `UPDATE partidos SET
        set1_ganador_id = ?, set1_j1_coronas = ?, set1_j2_coronas = ?,
        set2_ganador_id = ?, set2_j1_coronas = ?, set2_j2_coronas = ?,
        set3_ganador_id = ?, set3_j1_coronas = ?, set3_j2_coronas = ?,
        ganador_id = ?, pts_j1 = ?, pts_j2 = ?,
        modo_juego = ?, estado = 'JUGADO'
      WHERE id = ?`,
      [
        s1.ganadorId, s1.c1, s1.c2,
        s2 ? s2.ganadorId : null, s2 ? s2.c1 : null, s2 ? s2.c2 : null,
        s3Final ? s3Final.ganadorId : null, s3Final ? s3Final.c1 : null, s3Final ? s3Final.c2 : null,
        ganadorId, ptsJ1, ptsJ2,
        modo_juego || null, partido_id
      ]
    );

    // Propagar ganador (y perdedor en semifinales hacia 3er lugar) en eliminatorias
    if (partido.siguiente_partido_id) {
      const [[sig]] = await pool.query('SELECT * FROM partidos WHERE id = ?', [partido.siguiente_partido_id]);
      if (sig) {
        const campo = !sig.jugador1_id || sig.jugador1_id === perdedorId ? 'jugador1_id' : 'jugador2_id';
        await pool.query(`UPDATE partidos SET ${campo} = ? WHERE id = ?`, [ganadorId, sig.id]);
      }
    }

    if (partido.llave_codigo === 'SF1' || partido.llave_codigo === 'SF2') {
      const [[tercer]] = await pool.query(
        `SELECT * FROM partidos WHERE torneo_id = ? AND llave_codigo = '3RD'`,
        [partido.torneo_id]
      );
      if (tercer) {
        const campo3rd = partido.llave_codigo === 'SF1' ? 'jugador1_id' : 'jugador2_id';
        await pool.query(`UPDATE partidos SET ${campo3rd} = ? WHERE id = ?`, [perdedorId, tercer.id]);
      }
    }

    return res.status(200).json({ ok: true, mensaje: 'Resultado y coronas guardados' });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

function partidorEsBo1(partido) {
  return Number(partido.mejor_de) === 1;
}