import { getPool } from './_db.js';
import { verificarAdmin } from './_auth.js';
import { normalizarTag, obtenerBattlelogJugador } from './_cr-api.js';

function parsearBattleTime(raw) {
  if (!raw) return null;
  // Formato CR API: "20261129T214500.000Z"
  const m = String(raw).match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  if (m) {
    return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.000Z`);
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function mapearBatalla(b) {
  const c1 = Number(b.team?.[0]?.crowns ?? 0);
  const c2 = Number(b.opponent?.[0]?.crowns ?? 0);
  const fecha = parsearBattleTime(b.battleTime);

  return {
    battleTime: b.battleTime,
    fechaIso: fecha ? fecha.toISOString() : null,
    timestamp: fecha ? fecha.getTime() : 0,
    type: b.type || '',
    modo_juego: b.gameMode?.name || '',
    j1_coronas: c1,
    j2_coronas: c2,
    rival_nombre: b.opponent?.[0]?.name || '',
    rival_tag: b.opponent?.[0]?.tag || '',
    empate: c1 === c2
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' });
  }
  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const partidoId = Number(req.query.partido_id);
  if (!partidoId) {
    return res.status(400).json({ error: 'Debes indicar partido_id' });
  }

  try {
    const pool = getPool();
    const [[partido]] = await pool.query(
      `SELECT
         p.id,
         p.mejor_de,
         t.creado_en AS torneo_creado_en,
         j1.nickname AS j1_nick,
         j1.player_tag AS j1_tag,
         j2.nickname AS j2_nick,
         j2.player_tag AS j2_tag
       FROM partidos p
       INNER JOIN torneos t ON t.id = p.torneo_id
       LEFT JOIN jugadores j1 ON j1.id = p.jugador1_id
       LEFT JOIN jugadores j2 ON j2.id = p.jugador2_id
       WHERE p.id = ?`,
      [partidoId]
    );

    if (!partido) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }

    if (!partido.j1_tag) {
      return res.status(400).json({
        error: `El jugador 1 (${partido.j1_nick || 'J1'}) no tiene Player Tag registrado.`
      });
    }

    const esProduccion =
      process.env.VERCEL_ENV === 'production' ||
      process.env.NODE_ENV === 'production';

    const battlelog = await obtenerBattlelogJugador(partido.j1_tag);
    const maxSets = Number(partido.mejor_de) === 1 ? 1 : 3;

    // =========================================================================
    // AMBIENTE DE PRUEBA: tomar las últimas batallas 1v1 del jugador 1 (1 o 3 según mejor_de)
    // =========================================================================
    if (!esProduccion) {
      const ultimas1v1 = battlelog
        .filter(b => b.team?.length === 1 && b.opponent?.length === 1)
        .slice(0, maxSets)
        .map(mapearBatalla)
        .sort((a, b) => a.timestamp - b.timestamp);

      if (ultimas1v1.length === 0) {
        return res.status(404).json({
          error: `No se encontraron batallas 1v1 recientes para ${partido.j1_nick}.`
        });
      }

      const setsSugeridos = ultimas1v1.filter(b => !b.empate).slice(-maxSets);

      return res.status(200).json({
        ok: true,
        modo: 'prueba',
        batallas: ultimas1v1,
        setsSugeridos,
        mensaje:
          setsSugeridos.length === 0
            ? 'Las batallas recientes encontradas en modo prueba terminaron en empate.'
            : `Se cargaron las últimas ${ultimas1v1.length} batalla(s) del Jugador 1 (modo prueba).`
      });
    }

    // =========================================================================
    // PRODUCCIÓN: buscar partidas reales entre Jugador 1 y Jugador 2
    // =========================================================================
    if (!partido.j2_tag) {
      return res.status(400).json({
        error: `El jugador 2 (${partido.j2_nick || 'J2'}) no tiene Player Tag registrado.`
      });
    }

    const tagJ2Normalizado = normalizarTag(partido.j2_tag);
    const fechaMinTorneo = partido.torneo_creado_en
      ? new Date(partido.torneo_creado_en).getTime()
      : 0;

    const TIPOS_AMISTOSOS = new Set(['friendly', 'clanMate', 'tournament']);

    const batallasValidas = battlelog
      .filter(b => {
        if (b.team?.length !== 1 || b.opponent?.length !== 1) return false;
        if (!TIPOS_AMISTOSOS.has(b.type)) return false;

        const tagRival = normalizarTag(b.opponent[0]?.tag || '');
        if (tagRival !== tagJ2Normalizado) return false;

        const fecha = parsearBattleTime(b.battleTime);
        if (fechaMinTorneo && (!fecha || fecha.getTime() < fechaMinTorneo)) return false;

        return true;
      })
      .map(mapearBatalla)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (batallasValidas.length === 0) {
      return res.status(404).json({
        error: `No se encontraron batallas amistosas recientes entre ${partido.j1_nick} y ${partido.j2_nick}.`
      });
    }

    // Agrupar en sesiones (máximo 25 min entre sets) y tomar la sesión más reciente
    const MAX_GAP_MS = 25 * 60 * 1000;
    const sesiones = [];
    for (const bat of batallasValidas) {
      const ultimaSesion = sesiones[sesiones.length - 1];
      if (!ultimaSesion || bat.timestamp - ultimaSesion[ultimaSesion.length - 1].timestamp > MAX_GAP_MS) {
        sesiones.push([bat]);
      } else {
        ultimaSesion.push(bat);
      }
    }

    const sesionReciente = sesiones[sesiones.length - 1];
    const batallasRecientes = sesionReciente.slice(-maxSets);
    const setsSugeridos = batallasRecientes.filter(b => !b.empate);

    return res.status(200).json({
      ok: true,
      modo: 'produccion',
      batallas: batallasRecientes,
      setsSugeridos,
      mensaje: `Se encontraron ${batallasRecientes.length} batalla(s) recientes entre ${partido.j1_nick} y ${partido.j2_nick}.`
    });
  } catch (error) {
    console.error('Error en /api/partido-battlelog:', error);
    return res.status(400).json({ error: error.message || 'Error consultando battlelog' });
  }
}
