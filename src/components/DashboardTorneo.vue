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

// Orden visual del podio en escritorio: 2° - 1° - 3° (en móvil 1° arriba)
const podioVisual = computed(() => {
  const [p1, p2, p3] = podioPrincipal.value;
  return [
    { ...p2, orderClass: 'order-2 sm:order-1 sm:mt-6', cardStyle: 'border-slate-300/70 bg-gradient-to-b from-slate-700/40 to-arena-base', badgeClass: 'bg-slate-300 text-slate-950', icon: 'fa-medal text-slate-300' },
    { ...p1, orderClass: 'order-1 sm:order-2', cardStyle: 'border-corona bg-gradient-to-b from-amber-500/20 to-arena-base shadow-[0_0_24px_rgba(245,158,11,0.18)]', badgeClass: 'bg-corona text-arena-base', icon: 'fa-crown text-corona' },
    { ...p3, orderClass: 'order-3 sm:order-3 sm:mt-10', cardStyle: 'border-amber-700/80 bg-gradient-to-b from-amber-900/30 to-arena-base', badgeClass: 'bg-amber-700 text-amber-100', icon: 'fa-award text-amber-500' }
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

    <!-- Podio Principal -->
    <section class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <i class="fas fa-trophy text-corona"></i>
          <h2 class="sc-title text-sm sm:text-base text-white">Podio del Torneo</h2>
        </div>
        <span class="text-[11px] font-bold uppercase text-slate-400">
          {{ torneo.formato === 'LIGA' ? 'Clasificación Final' : 'Eliminatorias' }}
        </span>
      </div>

      <div class="p-4 sm:p-6">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 items-end">
          <div
            v-for="item in podioVisual"
            :key="item.puesto"
            class="rounded-[10px] border-2 p-4 text-center space-y-2 transition-transform"
            :class="[item.orderClass, item.cardStyle]"
          >
            <div class="flex items-center justify-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase" :class="item.badgeClass">
                {{ item.puesto }}° Lugar
              </span>
            </div>

            <div class="py-1">
              <i class="fas text-3xl" :class="item.icon"></i>
            </div>

            <div v-if="item.jugador">
              <div class="sc-title text-base sm:text-lg text-white truncate">{{ item.jugador.nickname }}</div>
              <div class="text-xs text-slate-400 font-medium truncate">{{ item.jugador.nombre_real }}</div>
              <div class="text-[11px] font-bold uppercase text-corona/90 mt-1">{{ item.detalle }}</div>
            </div>
            <div v-else class="py-2">
              <div class="text-xs font-bold text-slate-400 italic">Por definir</div>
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
