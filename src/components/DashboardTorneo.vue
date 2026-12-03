<script setup>
import { computed } from 'vue';

const props = defineProps({
  torneo: {
    type: Object,
    required: true
  },
  tabla: {
    type: Array,
    default: () => []
  },
  partidos: {
    type: Array,
    default: () => []
  }
});

const partidosJugados = computed(() =>
  props.partidos.filter(p => p.estado === 'JUGADO')
);

const estadisticasGlobales = computed(() => {
  let totalSets = 0;
  let totalTorres = 0;

  for (const p of partidosJugados.value) {
    if (p.set1_ganador_id) totalSets++;
    if (p.set2_ganador_id) totalSets++;
    if (p.set3_ganador_id) totalSets++;

    totalTorres +=
      Number(p.set1_j1_coronas ?? 0) + Number(p.set1_j2_coronas ?? 0) +
      Number(p.set2_j1_coronas ?? 0) + Number(p.set2_j2_coronas ?? 0) +
      Number(p.set3_j1_coronas ?? 0) + Number(p.set3_j2_coronas ?? 0);
  }

  return {
    partidosJugados: partidosJugados.value.length,
    totalPartidos: props.partidos.length,
    totalSets,
    totalTorres,
    participantes: props.tabla.length
  };
});

const mapaJugadores = computed(() => {
  const mapa = new Map();
  for (const j of props.tabla) {
    mapa.set(j.id, { id: j.id, nickname: j.nickname, nombre_real: j.nombre_real });
  }
  for (const p of props.partidos) {
    if (p.jugador1_id && !mapa.has(p.jugador1_id)) {
      mapa.set(p.jugador1_id, { id: p.jugador1_id, nickname: p.j1_nick, nombre_real: p.j1_nombre });
    }
    if (p.jugador2_id && !mapa.has(p.jugador2_id)) {
      mapa.set(p.jugador2_id, { id: p.jugador2_id, nickname: p.j2_nick, nombre_real: p.j2_nombre });
    }
  }
  return mapa;
});

function jugadorPorId(id) {
  if (!id) return null;
  return mapaJugadores.value.get(id) || null;
}

// Podio principal (Eliminatorias para MIXTO/ELIMINATORIA, o Tabla para LIGA)
const podioPrincipal = computed(() => {
  if (props.torneo?.formato === 'LIGA') {
    const [p1, p2, p3] = props.tabla;
    const hayJugados = partidosJugados.value.length > 0;
    return [
      { puesto: 1, jugador: hayJugados && p1 ? p1 : null, detalle: p1 ? `${p1.PTS} pts` : '' },
      { puesto: 2, jugador: hayJugados && p2 ? p2 : null, detalle: p2 ? `${p2.PTS} pts` : '' },
      { puesto: 3, jugador: hayJugados && p3 ? p3 : null, detalle: p3 ? `${p3.PTS} pts` : '' }
    ];
  }

  const finalMatch = props.partidos.find(p => p.llave_codigo === 'FIN');
  const tercerMatch = props.partidos.find(p => p.llave_codigo === '3RD');

  let primero = null;
  let segundo = null;
  let tercero = null;

  if (finalMatch?.estado === 'JUGADO' && finalMatch.ganador_id) {
    primero = jugadorPorId(finalMatch.ganador_id);
    const perdedorId = finalMatch.ganador_id === finalMatch.jugador1_id
      ? finalMatch.jugador2_id
      : finalMatch.jugador1_id;
    segundo = jugadorPorId(perdedorId);
  }

  if (tercerMatch?.estado === 'JUGADO' && tercerMatch.ganador_id) {
    tercero = jugadorPorId(tercerMatch.ganador_id);
  }

  return [
    { puesto: 1, jugador: primero, detalle: 'Campeón' },
    { puesto: 2, jugador: segundo, detalle: 'Subcampeón' },
    { puesto: 3, jugador: tercero, detalle: '3er Lugar' }
  ];
});

// Podio secundario de Liga (solo para torneos MIXTO)
const podioLiga = computed(() => {
  if (props.torneo?.formato !== 'MIXTO' || props.tabla.length === 0) return [];
  return props.tabla.slice(0, 3).map((j, idx) => ({
    puesto: idx + 1,
    jugador: j,
    pts: j.PTS,
    pg: j.PG,
    pp: j.PP,
    sg: j.SG,
    dc: j.DC
  }));
});

// Récords del torneo (calculados sobre todos los partidos jugados: Liga + Repechaje + Eliminatoria)
const records = computed(() => {
  const stats = new Map();

  const asegurar = (id) => {
    if (!id) return null;
    if (!stats.has(id)) {
      const info = jugadorPorId(id) || { id, nickname: 'Jugador', nombre_real: '' };
      stats.set(id, {
        ...info,
        partidasGanadas: 0,
        setsGanados: 0,
        torresDerribadas: 0
      });
    }
    return stats.get(id);
  };

  for (const j of props.tabla) asegurar(j.id);

  for (const p of partidosJugados.value) {
    const j1 = asegurar(p.jugador1_id);
    const j2 = asegurar(p.jugador2_id);

    if (p.ganador_id) {
      const g = asegurar(p.ganador_id);
      if (g) g.partidasGanadas++;
    }

    for (const setKey of ['set1_ganador_id', 'set2_ganador_id', 'set3_ganador_id']) {
      if (p[setKey]) {
        const sg = asegurar(p[setKey]);
        if (sg) sg.setsGanados++;
      }
    }

    if (j1) {
      j1.torresDerribadas +=
        Number(p.set1_j1_coronas ?? 0) +
        Number(p.set2_j1_coronas ?? 0) +
        Number(p.set3_j1_coronas ?? 0);
    }
    if (j2) {
      j2.torresDerribadas +=
        Number(p.set1_j2_coronas ?? 0) +
        Number(p.set2_j2_coronas ?? 0) +
        Number(p.set3_j2_coronas ?? 0);
    }
  }

  const lista = Array.from(stats.values());

  const obtenerLideres = (campo) => {
    const max = lista.reduce((m, item) => Math.max(m, item[campo]), 0);
    if (max <= 0) return { valor: 0, jugadores: [] };
    return {
      valor: max,
      jugadores: lista.filter(item => item[campo] === max)
    };
  };

  return {
    partidasGanadas: obtenerLideres('partidasGanadas'),
    setsGanados: obtenerLideres('setsGanados'),
    torresDerribadas: obtenerLideres('torresDerribadas')
  };
});

// Orden visual del podio: 2° (izquierda) - 1° (centro) - 3° (derecha)
const podioVisual = computed(() => {
  const [p1, p2, p3] = podioPrincipal.value;
  return [
    {
      ...p2,
      gif: '/images/gifs/emotes/dab_2nd_place.gif',
      pedestalHeight: 'h-20 sm:h-24',
      pedestalClass: 'bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 border-t-4 border-white shadow-[0_8px_20px_rgba(148,163,184,0.2)]',
      numeroClass: 'text-slate-900/80 text-2xl sm:text-4xl',
      badgeClass: 'bg-slate-200 text-slate-950',
      glowClass: 'drop-shadow-[0_6px_12px_rgba(203,213,225,0.3)]'
    },
    {
      ...p1,
      gif: '/images/gifs/emotes/trophie_1st_place.gif',
      pedestalHeight: 'h-28 sm:h-36',
      pedestalClass: 'bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border-t-4 border-amber-100 shadow-[0_8px_28px_rgba(245,158,11,0.35)]',
      numeroClass: 'text-amber-950/85 text-3xl sm:text-5xl',
      badgeClass: 'bg-corona text-arena-base',
      glowClass: 'drop-shadow-[0_8px_16px_rgba(245,158,11,0.45)]'
    },
    {
      ...p3,
      gif: '/images/gifs/emotes/clap_3rd_place.gif',
      pedestalHeight: 'h-14 sm:h-16',
      pedestalClass: 'bg-gradient-to-b from-orange-500 via-amber-700 to-amber-900 border-t-4 border-orange-300 shadow-[0_8px_18px_rgba(180,83,9,0.25)]',
      numeroClass: 'text-amber-100/85 text-xl sm:text-3xl',
      badgeClass: 'bg-amber-700 text-amber-100',
      glowClass: 'drop-shadow-[0_6px_12px_rgba(217,119,6,0.3)]'
    }
  ];
});
</script>

<template>
  <div class="space-y-5">
    <!-- Métricas rápidas -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div class="arena-panel p-3 text-center">
        <div class="text-[10px] font-extrabold uppercase text-slate-400">Participantes</div>
        <div class="sc-title text-xl text-white mt-0.5 tabular-nums">{{ estadisticasGlobales.participantes }}</div>
      </div>
      <div class="arena-panel p-3 text-center">
        <div class="text-[10px] font-extrabold uppercase text-slate-400">Partidos Jugados</div>
        <div class="sc-title text-xl text-corona mt-0.5 tabular-nums">
          {{ estadisticasGlobales.partidosJugados }}<span class="text-xs text-slate-400">/{{ estadisticasGlobales.totalPartidos }}</span>
        </div>
      </div>
      <div class="arena-panel p-3 text-center">
        <div class="text-[10px] font-extrabold uppercase text-slate-400">Sets Disputados</div>
        <div class="sc-title text-xl text-sky-300 mt-0.5 tabular-nums">{{ estadisticasGlobales.totalSets }}</div>
      </div>
      <div class="arena-panel p-3 text-center">
        <div class="text-[10px] font-extrabold uppercase text-slate-400">Torres Derribadas</div>
        <div class="sc-title text-xl text-amber-300 mt-0.5 tabular-nums">{{ estadisticasGlobales.totalTorres }}</div>
      </div>
    </div>

    <!-- Podio Final -->
    <section class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <i class="fas fa-trophy text-corona"></i>
          <h2 class="sc-title text-sm sm:text-base text-white">Podio Final</h2>
        </div>
        <span class="text-[11px] font-bold uppercase text-slate-400">
          {{ torneo.formato === 'LIGA' ? 'Clasificación Final' : (torneo.formato === 'MIXTO' ? 'Eliminatoria' : 'Eliminatoria Directa') }}
        </span>
      </div>

      <div class="px-2 pt-6 pb-4 sm:px-6 sm:pt-8 sm:pb-6 bg-gradient-to-b from-arena-base/40 to-arena-base/90">
        <div class="grid grid-cols-3 gap-1.5 sm:gap-4 items-end max-w-2xl mx-auto">
          <div
            v-for="item in podioVisual"
            :key="item.puesto"
            class="flex flex-col items-center min-w-0"
          >
            <!-- Emote GIF del ganador -->
            <div class="mb-2 flex items-center justify-center">
              <img
                v-if="item.jugador"
                :src="item.gif"
                :alt="`${item.puesto}° lugar`"
                class="object-contain"
                :class="[
                  item.puesto === 1 ? 'w-16 h-16 sm:w-24 sm:h-24' : 'w-14 h-14 sm:w-20 sm:h-20',
                  item.glowClass
                ]"
              >
              <div
                v-else
                class="rounded-full bg-arena-alt/60 border-2 border-dashed border-slate-600 flex items-center justify-center text-slate-500"
                :class="item.puesto === 1 ? 'w-14 h-14 sm:w-20 sm:h-20' : 'w-12 h-12 sm:w-16 sm:h-16'"
              >
                <i class="fas fa-question text-lg sm:text-xl"></i>
              </div>
            </div>

            <!-- Nombre y detalle sobre el escalón -->
            <div class="w-full text-center px-1 mb-2.5 min-w-0">
              <template v-if="item.jugador">
                <div
                  class="sc-title text-white truncate"
                  :class="item.puesto === 1 ? 'text-xs sm:text-lg text-corona' : 'text-[11px] sm:text-base'"
                >
                  {{ item.jugador.nickname }}
                </div>
                <div class="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                  {{ item.jugador.nombre_real }}
                </div>
                <span
                  class="inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold uppercase"
                  :class="item.badgeClass"
                >
                  {{ item.detalle }}
                </span>
              </template>
              <template v-else>
                <div class="text-[11px] sm:text-xs font-bold text-slate-500 italic">Por definir</div>
              </template>
            </div>

            <!-- Escalón físico del podio -->
            <div
              class="w-full rounded-t-[10px] flex flex-col items-center justify-center select-none relative overflow-hidden"
              :class="[item.pedestalHeight, item.pedestalClass]"
            >
              <span class="sc-title leading-none" :class="item.numeroClass">
                {{ item.puesto }}°
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Récords del Torneo -->
    <section class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex items-center gap-2">
        <i class="fas fa-bolt text-corona"></i>
        <h2 class="sc-title text-sm sm:text-base text-white">Récords del Torneo</h2>
      </div>

      <div class="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <!-- Más partidas ganadas -->
        <div class="bg-arena-base p-3.5 rounded-[8px] border-2 border-arena-border space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-extrabold uppercase text-slate-400">Más Partidas Ganadas</span>
            <i class="fas fa-medal text-corona"></i>
          </div>
          <div v-if="records.partidasGanadas.jugadores.length > 0" class="flex items-end justify-between gap-2">
            <div class="min-w-0 space-y-0.5">
              <div
                v-for="j in records.partidasGanadas.jugadores"
                :key="`pg-${j.id}`"
                class="font-extrabold text-white text-sm truncate"
              >
                {{ j.nickname }}
              </div>
            </div>
            <div class="sc-title text-2xl text-corona tabular-nums shrink-0">
              {{ records.partidasGanadas.valor }}
            </div>
          </div>
          <div v-else class="text-xs text-slate-500 italic">Sin datos aún</div>
        </div>

        <!-- Más sets ganados -->
        <div class="bg-arena-base p-3.5 rounded-[8px] border-2 border-arena-border space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-extrabold uppercase text-slate-400">Más Sets Ganados</span>
            <i class="fas fa-layer-group text-sky-400"></i>
          </div>
          <div v-if="records.setsGanados.jugadores.length > 0" class="flex items-end justify-between gap-2">
            <div class="min-w-0 space-y-0.5">
              <div
                v-for="j in records.setsGanados.jugadores"
                :key="`sg-${j.id}`"
                class="font-extrabold text-white text-sm truncate"
              >
                {{ j.nickname }}
              </div>
            </div>
            <div class="sc-title text-2xl text-sky-300 tabular-nums shrink-0">
              {{ records.setsGanados.valor }}
            </div>
          </div>
          <div v-else class="text-xs text-slate-500 italic">Sin datos aún</div>
        </div>

        <!-- Más torres derribadas -->
        <div class="bg-arena-base p-3.5 rounded-[8px] border-2 border-arena-border space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-extrabold uppercase text-slate-400">Más Torres Derribadas</span>
            <i class="fas fa-chess-rook text-amber-400"></i>
          </div>
          <div v-if="records.torresDerribadas.jugadores.length > 0" class="flex items-end justify-between gap-2">
            <div class="min-w-0 space-y-0.5">
              <div
                v-for="j in records.torresDerribadas.jugadores"
                :key="`td-${j.id}`"
                class="font-extrabold text-white text-sm truncate"
              >
                {{ j.nickname }}
              </div>
            </div>
            <div class="sc-title text-2xl text-amber-300 tabular-nums shrink-0">
              {{ records.torresDerribadas.valor }}
            </div>
          </div>
          <div v-else class="text-xs text-slate-500 italic">Sin registro de coronas</div>
        </div>
      </div>
    </section>

    <!-- Podio Secundario de Liga (solo para torneos MIXTO) -->
    <section v-if="torneo.formato === 'MIXTO' && podioLiga.length > 0" class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <i class="fas fa-list-ol text-sky-300"></i>
          <h2 class="sc-title text-sm sm:text-base text-white">Podio de Fase Regular (Liga)</h2>
        </div>
        <span class="text-[11px] font-bold uppercase text-slate-400">Top 3</span>
      </div>

      <div class="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          v-for="item in podioLiga"
          :key="`liga-${item.jugador.id}`"
          class="bg-arena-base p-3.5 rounded-[8px] border-2 border-arena-border flex items-center justify-between gap-3"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span
              class="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 tabular-nums"
              :class="item.puesto === 1 ? 'bg-corona text-arena-base' : (item.puesto === 2 ? 'bg-slate-300 text-slate-950' : 'bg-amber-700 text-amber-100')"
            >
              {{ item.puesto }}°
            </span>
            <div class="min-w-0">
              <div class="font-extrabold text-white text-sm truncate">{{ item.jugador.nickname }}</div>
              <div class="text-[11px] text-slate-400 truncate">{{ item.jugador.nombre_real }}</div>
            </div>
          </div>

          <div class="text-right shrink-0 tabular-nums">
            <div class="sc-title text-base text-corona">{{ item.pts }} pts</div>
            <div class="text-[10px] font-bold text-slate-400">{{ item.pg }}G - {{ item.pp }}P</div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
