import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';
import { normalizarTag, obtenerBattlelogJugador } from '../_cr-api.js';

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

function esBatallaDuelo(b) {
  const tipo = String(b.type || '').toLowerCase();
  const modo = String(b.gameMode?.name || '').toLowerCase();
  const tieneRounds = Array.isArray(b.team?.[0]?.rounds) && b.team[0].rounds.length > 0;
  return tieneRounds || tipo.includes('duel') || modo.includes('duel');
}

function calcularCoronasContraRival(roundRival) {
  if (!roundRival) return 0;
  const kingHp = roundRival.kingTowerHitPoints;
  if (kingHp === undefined || kingHp === null || Number(kingHp) <= 0) {
    return 3;
  }
  const princesasVivas = Array.isArray(roundRival.princessTowersHitPoints)
    ? roundRival.princessTowersHitPoints.filter(hp => Number(hp) > 0).length
    : 0;
  return Math.max(0, Math.min(2, 2 - princesasVivas));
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

function mapearDuelo(b, maxSets) {
  const base = mapearBatalla(b);
  const teamRounds = Array.isArray(b.team?.[0]?.rounds) ? b.team[0].rounds : [];
  const oppRounds = Array.isArray(b.opponent?.[0]?.rounds) ? b.opponent[0].rounds : [];
  const totalRounds = Math.min(teamRounds.length, oppRounds.length);

  let sets = [];
  let coronasExactas = false;

  if (totalRounds > 0) {
    coronasExactas = true;
    for (let i = 0; i < totalRounds; i++) {
      const r1 = teamRounds[i];
      const r2 = oppRounds[i];
      const c1Round = r1?.crowns !== undefined ? Number(r1.crowns) : calcularCoronasContraRival(r2);
      const c2Round = r2?.crowns !== undefined ? Number(r2.crowns) : calcularCoronasContraRival(r1);
      sets.push({
        j1_coronas: c1Round,
        j2_coronas: c2Round,
        empate: c1Round === c2Round,
        modo_juego: base.modo_juego || 'Duel'
      });
    }
  } else {
    const w1 = Math.max(0, Math.min(3, base.j1_coronas));
    const w2 = Math.max(0, Math.min(3, base.j2_coronas));
    const ganoJ1 = w1 >= w2;
    let r1 = w1;
    let r2 = w2;
    while (r1 > 0 || r2 > 0) {
      if (ganoJ1) {
        if (r2 > 0 && r1 === 1) {
          sets.push({ j1_coronas: 0, j2_coronas: 1, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r2--;
        } else if (r1 > 0) {
          sets.push({ j1_coronas: 1, j2_coronas: 0, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r1--;
        } else {
          sets.push({ j1_coronas: 0, j2_coronas: 1, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r2--;
        }
      } else {
        if (r1 > 0 && r2 === 1) {
          sets.push({ j1_coronas: 1, j2_coronas: 0, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r1--;
        } else if (r2 > 0) {
          sets.push({ j1_coronas: 0, j2_coronas: 1, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r2--;
        } else {
          sets.push({ j1_coronas: 1, j2_coronas: 0, empate: false, modo_juego: base.modo_juego || 'Duel' });
          r1--;
        }
      }
    }
  }

  return {
    ...base,
    esDuelo: true,
    coronasExactas,
    sets: sets.slice(0, maxSets)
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
    // AMBIENTE DE PRUEBA: tomar el duelo más reciente (si existe) y las últimas batallas 1v1 no-duelo
    // =========================================================================
    if (!esProduccion) {
      const batallas1v1 = battlelog.filter(b => b.team?.length === 1 && b.opponent?.length === 1);
      const dueloRaw = batallas1v1.find(esBatallaDuelo) || null;
      const dueloReciente = dueloRaw ? mapearDuelo(dueloRaw, maxSets) : null;

      const ultimas1v1 = batallas1v1
        .filter(b => !esBatallaDuelo(b))
        .slice(0, maxSets)
        .map(mapearBatalla)
        .sort((a, b) => a.timestamp - b.timestamp);

      if (!dueloReciente && ultimas1v1.length === 0) {
        return res.status(404).json({
          error: `No se encontraron batallas 1v1 recientes para ${partido.j1_nick}.`
        });
      }

      const setsSugeridos = ultimas1v1.filter(b => !b.empate).slice(-maxSets);

      let mensaje = `Se cargaron las últimas ${ultimas1v1.length} batalla(s) del Jugador 1 (modo prueba).`;
      if (dueloReciente && ultimas1v1.length > 0) {
        mensaje = 'Se encontró un Duelo reciente y batallas normales (modo prueba). Elige cuál usar.';
      } else if (dueloReciente) {
        mensaje = 'Se cargó el Duelo reciente del Jugador 1 (modo prueba).';
      } else if (setsSugeridos.length === 0) {
        mensaje = 'Las batallas recientes encontradas en modo prueba terminaron en empate.';
      }

      return res.status(200).json({
        ok: true,
        modo: 'prueba',
        batallas: ultimas1v1,
        setsSugeridos,
        dueloReciente,
        mensaje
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

    const batallasValidasRaw = battlelog.filter(b => {
      if (b.team?.length !== 1 || b.opponent?.length !== 1) return false;
      if (!TIPOS_AMISTOSOS.has(b.type)) return false;

      const tagRival = normalizarTag(b.opponent[0]?.tag || '');
      if (tagRival !== tagJ2Normalizado) return false;

      const fecha = parsearBattleTime(b.battleTime);
      if (fechaMinTorneo && (!fecha || fecha.getTime() < fechaMinTorneo)) return false;

      return true;
    });

    const duelosValidados = batallasValidasRaw
      .filter(esBatallaDuelo)
      .map(b => mapearDuelo(b, maxSets))
      .sort((a, b) => a.timestamp - b.timestamp);

    const dueloReciente = duelosValidados.length > 0
      ? duelosValidados[duelosValidados.length - 1]
      : null;

    const batallasNormales = batallasValidasRaw
      .filter(b => !esBatallaDuelo(b))
      .map(mapearBatalla)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (!dueloReciente && batallasNormales.length === 0) {
      return res.status(404).json({
        error: `No se encontraron batallas amistosas recientes entre ${partido.j1_nick} y ${partido.j2_nick}.`
      });
    }

    let batallasRecientes = [];
    if (batallasNormales.length > 0) {
      // Agrupar en sesiones (máximo 25 min entre sets) y tomar la sesión más reciente
      const MAX_GAP_MS = 25 * 60 * 1000;
      const sesiones = [];
      for (const bat of batallasNormales) {
        const ultimaSesion = sesiones[sesiones.length - 1];
        if (!ultimaSesion || bat.timestamp - ultimaSesion[ultimaSesion.length - 1].timestamp > MAX_GAP_MS) {
          sesiones.push([bat]);
        } else {
          ultimaSesion.push(bat);
        }
      }

      const sesionReciente = sesiones[sesiones.length - 1];
      batallasRecientes = sesionReciente.slice(-maxSets);
    }

    const setsSugeridos = batallasRecientes.filter(b => !b.empate);

    let mensaje = `Se encontraron ${batallasRecientes.length} batalla(s) recientes entre ${partido.j1_nick} y ${partido.j2_nick}.`;
    if (dueloReciente && batallasRecientes.length > 0) {
      mensaje = `Se encontró un Duelo reciente y ${batallasRecientes.length} batalla(s) normales. Elige cuál usar.`;
    } else if (dueloReciente) {
      mensaje = `Se encontró un Duelo reciente entre ${partido.j1_nick} y ${partido.j2_nick}.`;
    }

    return res.status(200).json({
      ok: true,
      modo: 'produccion',
      batallas: batallasRecientes,
      setsSugeridos,
      dueloReciente,
      mensaje
    });
  } catch (error) {
    console.error('Error en /api/partido-battlelog:', error);
    return res.status(400).json({ error: error.message || 'Error consultando battlelog' });
  }
}
