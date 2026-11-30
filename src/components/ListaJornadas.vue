<script setup>
import { ref, computed, watch } from 'vue';
import { marcadorTexto, detalleCoronas } from '../utils/partidos.js';

const props = defineProps({
  rondas: { type: Array, default: () => [] },
  partidos: { type: Array, default: () => [] },
  esAdmin: { type: Boolean, default: false },
  cargando: { type: Boolean, default: false }
});

defineEmits(['editarPartido']);

const rondaSeleccionada = ref('TODAS');

// Cuando cargan rondas nuevas (al iniciar o cambiar de torneo), enfocar la primera ronda pendiente
watch(
  () => props.rondas,
  (nuevasRondas) => {
    const activa = nuevasRondas.find(r =>
      props.partidos.some(p => p.ronda_id === r.id && p.estado === 'PENDIENTE' && p.jugador1_id)
    );
    rondaSeleccionada.value = activa ? activa.id : 'TODAS';
  },
  { immediate: true }
);

// Equivalente a useMemo(), sin arreglo de dependencias manual
const rondasFiltradas = computed(() => {
  if (rondaSeleccionada.value === 'TODAS') return props.rondas;
  return props.rondas.filter(r => r.id === rondaSeleccionada.value);
});

function partidosPorRonda(rondaId) {
  return props.partidos.filter(p => p.ronda_id === rondaId);
}

function resumenRonda(rondaId) {
  const lista = partidosPorRonda(rondaId);
  const jugados = lista.filter(p => p.estado === 'JUGADO').length;
  return `(${jugados}/${lista.length})`;
}

function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  return new Date(fechaIso).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC'
  });
}
</script>

<template>
  <div class="space-y-4">
    <!-- Selector de Rondas -->
    <div v-if="rondas.length > 0" class="arena-panel p-3">
      <div class="flex items-center justify-between mb-2">
        <span class="sc-title text-xs text-slate-300">Seleccionar Ronda / Fase</span>
        <button @click="rondaSeleccionada = 'TODAS'"
                class="text-xs font-bold px-2.5 py-1 rounded border cursor-pointer"
                :class="rondaSeleccionada === 'TODAS' ? 'bg-rey border-rey text-white' : 'bg-arena-alt border-arena-border text-slate-300'">
          Ver Todas
        </button>
      </div>
      <div class="flex sm:flex-wrap overflow-x-auto gap-1.5 pb-1 -mx-1 px-1">
        <button v-for="r in rondas" :key="r.id"
                @click="rondaSeleccionada = r.id"
                class="shrink-0 px-3 py-1.5 rounded-[6px] text-xs font-bold border-2 transition-colors cursor-pointer"
                :class="rondaSeleccionada === r.id ? 'bg-rey border-rey-dark text-white' : 'bg-arena-alt border-arena-border text-slate-300 hover:border-slate-500'">
          <span>{{ r.nombre }}</span>
          <span class="ml-1 opacity-75">{{ resumenRonda(r.id) }}</span>
        </button>
      </div>
    </div>

    <div v-if="!cargando && rondas.length === 0" class="arena-panel p-8 text-center text-slate-400 text-sm">
      <i class="fas fa-calendar-times text-2xl mb-2 block"></i>
      Aún no se han generado las jornadas para este torneo.
    </div>

    <!-- Tarjetas de Rondas -->
    <div v-for="r in rondasFiltradas" :key="r.id" class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <h3 class="sc-title text-sm text-white">{{ r.nombre }}</h3>
          <span class="px-2 py-0.5 rounded bg-arena-base border border-arena-border text-xs font-bold text-corona">
            {{ r.mejor_de === 1 ? '1 SET (MUERTE SÚBITA)' : `MEJOR DE ${r.mejor_de}` }}
          </span>
        </div>
        <div class="flex items-center gap-3 text-xs font-semibold text-slate-300">
          <span v-if="r.modo_juego_default">
            <i class="fas fa-gamepad mr-1 text-slate-400"></i><strong class="text-white">{{ r.modo_juego_default }}</strong>
          </span>
          <span v-if="r.fecha_programada">
            <i class="far fa-calendar-alt mr-1 text-slate-400"></i>{{ formatearFecha(r.fecha_programada) }}
          </span>
        </div>
      </div>

      <div class="divide-y-2 divide-arena-border">
        <div v-for="p in partidosPorRonda(r.id)" :key="p.id"
             class="p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-arena-alt/40">

          <!-- Enfrentamiento 1v1 -->
          <div class="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 min-w-0">
            <div class="text-right min-w-0">
              <div class="font-bold text-xs sm:text-base flex items-center justify-end gap-1.5"
                   :class="p.ganador_id === p.jugador1_id ? 'text-corona' : 'text-white'">
                <span class="truncate">{{ p.j1_nick || 'Por definir' }}</span>
                <i class="w-2.5 h-2.5 rounded-sm bg-rey inline-block shrink-0"></i>
              </div>
              <div class="text-[11px] sm:text-xs text-slate-400 truncate">{{ p.j1_nombre || '' }}</div>
            </div>

            <div class="px-2 sm:px-3 py-1 sm:py-1.5 rounded-[6px] bg-arena-base border-2 border-arena-border text-center min-w-[74px] sm:min-w-[92px] tabular-nums shrink-0">
              <template v-if="p.estado === 'JUGADO'">
                <div class="font-extrabold text-sm sm:text-base text-white tracking-wider">{{ marcadorTexto(p) }}</div>
                <div v-if="detalleCoronas(p).length" class="flex justify-center gap-1 mt-0.5 flex-wrap">
                  <span v-for="(parcial, i) in detalleCoronas(p)" :key="i"
                        class="px-1 rounded bg-arena-alt text-[9px] font-bold text-corona border border-arena-border">
                    {{ parcial }}
                  </span>
                </div>
                <div v-else-if="p.pts_j1 !== null" class="text-[10px] font-bold text-slate-400">
                  {{ p.pts_j1 }} pts - {{ p.pts_j2 }} pts
                </div>
              </template>
              <span v-else class="text-xs font-extrabold uppercase text-slate-400">VS</span>
            </div>

            <div class="text-left min-w-0">
              <div class="font-bold text-xs sm:text-base flex items-center gap-1.5"
                   :class="p.ganador_id === p.jugador2_id ? 'text-corona' : 'text-white'">
                <i class="w-2.5 h-2.5 rounded-sm bg-rival inline-block shrink-0"></i>
                <span class="truncate">{{ p.j2_nick || 'Por definir' }}</span>
              </div>
              <div class="text-[11px] sm:text-xs text-slate-400 truncate">{{ p.j2_nombre || '' }}</div>
            </div>
          </div>

          <!-- Metadata + Botón Admin -->
          <div class="flex items-center justify-between sm:justify-end gap-2.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-arena-border">
            <span v-if="p.modo_juego"
                  class="px-2 py-0.5 rounded bg-arena-alt border border-arena-border text-[11px] font-semibold text-slate-300">
              {{ p.modo_juego }}
            </span>
            <span class="px-2 py-0.5 rounded text-[11px] font-extrabold uppercase border"
                  :class="p.estado === 'JUGADO' ? 'bg-emerald-950 border-emerald-600 text-emerald-300' : 'bg-arena-alt border-slate-600 text-slate-300'">
              {{ p.estado === 'JUGADO' ? 'Finalizada' : 'Pendiente' }}
            </span>
            <button v-if="esAdmin && p.jugador1_id && p.jugador2_id"
                    @click="$emit('editarPartido', p)"
                    class="btn-arcade text-[11px] px-3 py-1.5"
                    :class="p.estado === 'JUGADO' ? 'bg-arena-alt border-slate-900 text-white' : 'bg-corona border-corona-dark text-arena-base'">
              <i class="fas mr-1" :class="p.estado === 'JUGADO' ? 'fa-edit' : 'fa-check'"></i>
              <span>{{ p.estado === 'JUGADO' ? 'Editar' : 'Registrar' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>