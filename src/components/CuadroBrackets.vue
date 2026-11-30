<script setup>
import { ref, computed } from 'vue';
import { setsJugador } from '../utils/partidos.js';

const props = defineProps({
  partidos: { type: Array, default: () => [] },
  esAdmin: { type: Boolean, default: false },
  guardando: { type: Boolean, default: false }
});

defineEmits(['editarPartido', 'poblarLlaves']);

const faseMovilIdx = ref(0);

const columnasBracket = [
  {
    titulo: 'Repechaje (1 Set)',
    tituloCorto: 'Repechaje',
    colorClase: 'text-slate-300',
    espaciado: 'space-y-6',
    llaves: [
      { code: 'REP_8_9', label: '8° vs 9° (Define 8vo)', ph1: '8° Lugar', ph2: '9° Lugar' },
      { code: 'REP_7_10', label: '7° vs 10° (Define 7mo)', ph1: '7° Lugar', ph2: '10° Lugar' }
    ]
  },
  {
    titulo: 'Cuartos de Final',
    tituloCorto: 'Cuartos',
    colorClase: 'text-rey',
    espaciado: 'space-y-4',
    llaves: [
      { code: 'QF1', label: '1° vs 8°', ph1: '1° Lugar', ph2: 'Ganador Rep.' },
      { code: 'QF2', label: '2° vs 7°', ph1: '2° Lugar', ph2: 'Ganador Rep.' },
      { code: 'QF3', label: '3° vs 6°', ph1: '3° Lugar', ph2: '6° Lugar' },
      { code: 'QF4', label: '4° vs 5°', ph1: '4° Lugar', ph2: '5° Lugar' }
    ]
  },
  {
    titulo: 'Semifinales',
    tituloCorto: 'Semis',
    colorClase: 'text-rey',
    espaciado: 'space-y-16',
    llaves: [
      { code: 'SF1', label: 'Semifinal 1', ph1: 'Ganador QF1', ph2: 'Ganador QF2' },
      { code: 'SF2', label: 'Semifinal 2', ph1: 'Ganador QF3', ph2: 'Ganador QF4' }
    ]
  },
  {
    titulo: 'Podio Final',
    tituloCorto: 'Final',
    colorClase: 'text-corona border-corona',
    espaciado: 'space-y-10',
    llaves: [
      { code: 'FIN', label: 'Gran Final', ph1: 'Ganador SF1', ph2: 'Ganador SF2', destacada: true },
      { code: '3RD', label: 'Partido 3er Lugar', ph1: 'Perdedor SF1', ph2: 'Perdedor SF2' }
    ]
  }
];

// Indexamos los partidos por llave_codigo en O(1) cada vez que cambia props.partidos
const mapaLlaves = computed(() => {
  const mapa = {};
  for (const p of props.partidos) {
    if (p.llave_codigo) mapa[p.llave_codigo] = p;
  }
  return mapa;
});
</script>

<template>
  <div class="arena-panel p-3 sm:p-4 overflow-hidden md:overflow-x-auto">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-arena-border">
      <div>
        <h2 class="sc-title text-sm sm:text-base text-white">Cuadro de Eliminación Directa</h2>
        <p class="text-[11px] sm:text-xs text-slate-400 mt-0.5">Repechaje a 1 set &bull; Cuartos, Semifinales, 3er Lugar y Final al mejor de 3</p>
      </div>
      <button v-if="esAdmin" @click="$emit('poblarLlaves')" :disabled="guardando"
              class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-3.5 py-2 flex items-center gap-1.5 w-full sm:w-auto justify-center">
        <i class="fas" :class="guardando ? 'fa-spinner fa-spin' : 'fa-magic'"></i>
        <span>Actualizar Cruces desde Tabla</span>
      </button>
    </div>

    <!-- Vista Móvil por Fases (sin scroll horizontal) -->
    <div class="md:hidden space-y-3">
      <div class="flex overflow-x-auto gap-1.5 pb-1">
        <button
          v-for="(col, idx) in columnasBracket"
          :key="col.titulo"
          type="button"
          @click="faseMovilIdx = idx"
          class="shrink-0 flex-1 px-3 py-2 rounded-[7px] text-xs font-extrabold uppercase border-2 transition-colors cursor-pointer text-center"
          :class="faseMovilIdx === idx
            ? 'bg-rey border-rey-dark text-white'
            : 'bg-arena-base border-arena-border text-slate-300'"
        >
          {{ col.tituloCorto }}
        </button>
      </div>

      <div class="space-y-3">
        <div
          class="sc-title text-xs text-center bg-arena-alt py-1.5 rounded border border-arena-border"
          :class="columnasBracket[faseMovilIdx].colorClase"
        >
          {{ columnasBracket[faseMovilIdx].titulo }}
        </div>

        <div
          v-for="llave in columnasBracket[faseMovilIdx].llaves"
          :key="llave.code"
          class="bg-arena-base border-2 rounded-[8px] overflow-hidden"
          :class="llave.destacada ? 'border-corona' : 'border-arena-border'"
        >
          <div
            class="px-3 py-1.5 text-[11px] font-extrabold uppercase flex justify-between items-center"
            :class="llave.destacada ? 'bg-corona text-arena-base' : 'bg-arena-alt text-slate-300'"
          >
            <span>{{ llave.label }}</span>
            <button
              v-if="esAdmin && mapaLlaves[llave.code]?.jugador1_id && mapaLlaves[llave.code]?.jugador2_id"
              @click="$emit('editarPartido', mapaLlaves[llave.code])"
              class="underline cursor-pointer font-extrabold"
              :class="llave.destacada ? 'text-arena-base' : 'text-corona'"
            >
              Editar
            </button>
          </div>

          <div class="divide-y divide-arena-border text-sm tabular-nums">
            <div
              class="px-3 py-2.5 flex justify-between items-center gap-2"
              :class="mapaLlaves[llave.code]?.ganador_id && mapaLlaves[llave.code]?.ganador_id === mapaLlaves[llave.code]?.jugador1_id ? 'bg-corona/15 font-extrabold text-corona' : 'text-white'"
            >
              <span class="truncate">{{ mapaLlaves[llave.code]?.j1_nick || llave.ph1 }}</span>
              <span class="font-extrabold text-base shrink-0">
                {{ mapaLlaves[llave.code]?.estado === 'JUGADO' ? setsJugador(mapaLlaves[llave.code], mapaLlaves[llave.code].jugador1_id) : '-' }}
              </span>
            </div>

            <div
              class="px-3 py-2.5 flex justify-between items-center gap-2"
              :class="mapaLlaves[llave.code]?.ganador_id && mapaLlaves[llave.code]?.ganador_id === mapaLlaves[llave.code]?.jugador2_id ? 'bg-corona/15 font-extrabold text-corona' : 'text-white'"
            >
              <span class="truncate">{{ mapaLlaves[llave.code]?.j2_nick || llave.ph2 }}</span>
              <span class="font-extrabold text-base shrink-0">
                {{ mapaLlaves[llave.code]?.estado === 'JUGADO' ? setsJugador(mapaLlaves[llave.code], mapaLlaves[llave.code].jugador2_id) : '-' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Vista Escritorio (Cuadro completo de 4 columnas) -->
    <div class="hidden md:grid min-w-[920px] grid-cols-4 gap-6 items-center py-2">
      <div v-for="col in columnasBracket" :key="col.titulo" :class="col.espaciado">
        <div class="sc-title text-xs text-center bg-arena-alt py-1.5 rounded border border-arena-border" :class="col.colorClase">
          {{ col.titulo }}
        </div>

        <div v-for="llave in col.llaves" :key="llave.code"
             class="bg-arena-base border-2 rounded-[7px] overflow-hidden"
             :class="llave.destacada ? 'border-corona' : 'border-arena-border'">

          <div class="px-2.5 py-1 text-[10px] font-extrabold uppercase flex justify-between"
               :class="llave.destacada ? 'bg-corona text-arena-base' : 'bg-arena-alt text-slate-300'">
            <span>{{ llave.label }}</span>
            <button v-if="esAdmin && mapaLlaves[llave.code]?.jugador1_id && mapaLlaves[llave.code]?.jugador2_id"
                    @click="$emit('editarPartido', mapaLlaves[llave.code])"
                    class="underline cursor-pointer"
                    :class="llave.destacada ? 'text-arena-base' : 'text-corona'">
              Editar
            </button>
          </div>

          <div class="divide-y divide-arena-border text-xs tabular-nums">
            <div class="px-2.5 py-2 flex justify-between items-center"
                 :class="mapaLlaves[llave.code]?.ganador_id && mapaLlaves[llave.code]?.ganador_id === mapaLlaves[llave.code]?.jugador1_id ? 'bg-corona/15 font-extrabold text-corona' : 'text-white'">
              <span>{{ mapaLlaves[llave.code]?.j1_nick || llave.ph1 }}</span>
              <span class="font-bold">
                {{ mapaLlaves[llave.code]?.estado === 'JUGADO' ? setsJugador(mapaLlaves[llave.code], mapaLlaves[llave.code].jugador1_id) : '-' }}
              </span>
            </div>

            <div class="px-2.5 py-2 flex justify-between items-center"
                 :class="mapaLlaves[llave.code]?.ganador_id && mapaLlaves[llave.code]?.ganador_id === mapaLlaves[llave.code]?.jugador2_id ? 'bg-corona/15 font-extrabold text-corona' : 'text-white'">
              <span>{{ mapaLlaves[llave.code]?.j2_nick || llave.ph2 }}</span>
              <span class="font-bold">
                {{ mapaLlaves[llave.code]?.estado === 'JUGADO' ? setsJugador(mapaLlaves[llave.code], mapaLlaves[llave.code].jugador2_id) : '-' }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>