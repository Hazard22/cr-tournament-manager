<script setup>
import { ref, watch } from 'vue';
import { obtenerBattlelogPartido } from '../services/partidos.js';
import { formatearHora } from '../utils/fechas.js';

const props = defineProps({
  partidoId: { type: [Number, String], default: null },
  mejorDe: { type: Number, default: 3 },
  adminPin: { type: String, required: true },
  disabled: { type: Boolean, default: false }
});

const emit = defineEmits(['aplicarSets', 'aviso']);

const buscandoCr = ref(false);
const batallasCr = ref([]);
const dueloCr = ref(null);
const fuenteSeleccionada = ref('');
const modoCr = ref('');

watch(
  () => props.partidoId,
  () => {
    batallasCr.value = [];
    dueloCr.value = null;
    fuenteSeleccionada.value = '';
    modoCr.value = '';
  },
  { immediate: true }
);

function seleccionarFuente(fuente) {
  if (fuente === 'duelo' && dueloCr.value) {
    fuenteSeleccionada.value = 'duelo';
    const setsDuelo = (dueloCr.value.sets || []).filter(s => !s.empate);
    const sets = setsDuelo.length > 0 ? setsDuelo : (dueloCr.value.sets || []);
    emit('aplicarSets', {
      sets,
      modoJuego: sets[0]?.modo_juego || dueloCr.value.modo_juego || ''
    });
    return;
  }

  if (fuente === 'normales' && batallasCr.value.length > 0) {
    fuenteSeleccionada.value = 'normales';
    const maxSets = props.mejorDe === 1 ? 1 : 3;
    const sets = batallasCr.value.filter(b => !b.empate).slice(-maxSets);
    emit('aplicarSets', {
      sets,
      modoJuego: sets[0]?.modo_juego || ''
    });
  }
}

async function buscarEnClashRoyale() {
  if (!props.partidoId) return;
  buscandoCr.value = true;
  try {
    const data = await obtenerBattlelogPartido(props.partidoId, props.adminPin);

    batallasCr.value = data.batallas || [];
    dueloCr.value = data.dueloReciente || null;
    modoCr.value = data.modo || '';
    fuenteSeleccionada.value = '';

    if (dueloCr.value && batallasCr.value.length > 0) {
      const ultimaNormal = batallasCr.value[batallasCr.value.length - 1];
      const dueloMasReciente = dueloCr.value.timestamp >= (ultimaNormal?.timestamp || 0);
      seleccionarFuente(dueloMasReciente ? 'duelo' : 'normales');
    } else if (dueloCr.value) {
      seleccionarFuente('duelo');
    } else if (batallasCr.value.length > 0) {
      const sets = data.setsSugeridos || [];
      fuenteSeleccionada.value = 'normales';
      emit('aplicarSets', {
        sets,
        modoJuego: sets[0]?.modo_juego || ''
      });
    }

    emit('aviso', data.mensaje || 'Batallas obtenidas de Clash Royale');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    buscandoCr.value = false;
  }
}
</script>

<template>
  <div class="bg-arena-base p-3 rounded-[7px] border-2 border-arena-border space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="text-xs font-bold text-slate-300">
        <i class="fas fa-bolt text-corona mr-1"></i>
        Importar resultado desde Battlelog
      </div>
      <button
        type="button"
        @click="buscarEnClashRoyale"
        :disabled="buscandoCr || disabled"
        class="btn-arcade bg-rey border-rey-dark text-white text-[11px] px-3 py-1.5 flex items-center gap-1.5"
      >
        <i class="fas" :class="buscandoCr ? 'fa-spinner fa-spin' : 'fa-cloud-download-alt'"></i>
        <span>{{ buscandoCr ? 'Buscando...' : 'Traer de Clash Royale' }}</span>
      </button>
    </div>

    <div v-if="dueloCr || batallasCr.length > 0" class="space-y-2.5 pt-2 border-t border-arena-border">
      <div class="flex items-center justify-between text-[10px] font-extrabold uppercase text-slate-400">
        <span>
          {{ dueloCr && batallasCr.length > 0
            ? 'Elige qué usar para rellenar los sets'
            : (dueloCr ? 'Duelo reciente encontrado' : `Batallas encontradas (${batallasCr.length})`) }}
        </span>
        <span v-if="modoCr === 'prueba'" class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
          Modo Prueba
        </span>
      </div>

      <!-- Opción 1: Duelo reciente -->
      <div
        v-if="dueloCr"
        @click="seleccionarFuente('duelo')"
        class="p-2.5 rounded bg-arena-card border-2 transition-colors space-y-1.5 cursor-pointer"
        :class="fuenteSeleccionada === 'duelo' ? 'border-corona' : 'border-arena-border hover:border-slate-500'"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/40 text-[10px] font-extrabold uppercase shrink-0">
              Duelo
            </span>
            <span class="font-bold text-white text-xs tabular-nums">{{ dueloCr.j1_coronas }} - {{ dueloCr.j2_coronas }}</span>
            <span class="text-slate-400 text-[11px] truncate">{{ dueloCr.modo_juego }}</span>
            <span v-if="modoCr === 'prueba' && dueloCr.rival_nombre" class="text-sky-300 text-[11px] truncate">
              vs {{ dueloCr.rival_nombre }}
            </span>
          </div>
          <span class="text-[10px] text-slate-400 shrink-0">{{ formatearHora(dueloCr.fechaIso) }}</span>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="(s, idx) in dueloCr.sets"
              :key="idx"
              class="px-2 py-0.5 rounded bg-arena-base border border-arena-border text-[11px] text-slate-200 tabular-nums"
            >
              Set {{ idx + 1 }}: <strong class="text-white">{{ s.j1_coronas }}-{{ s.j2_coronas }}</strong>
            </span>
          </div>
          <span
            class="text-[10px] font-extrabold uppercase"
            :class="fuenteSeleccionada === 'duelo' ? 'text-corona' : 'text-slate-400'"
          >
            {{ fuenteSeleccionada === 'duelo' ? 'Seleccionado' : 'Usar Duelo' }}
          </span>
        </div>

        <div v-if="!dueloCr.coronasExactas" class="text-[10px] text-amber-300/90">
          Sin detalle de rounds en la API; coronas estimadas según sets ganados.
        </div>
      </div>

      <!-- Opción 2: Últimos combates normales (no duelo) -->
      <div
        v-if="batallasCr.length > 0"
        @click="seleccionarFuente('normales')"
        class="p-2.5 rounded bg-arena-card border-2 transition-colors space-y-1.5"
        :class="[
          dueloCr ? 'cursor-pointer' : '',
          dueloCr && fuenteSeleccionada === 'normales' ? 'border-rey' : 'border-arena-border',
          dueloCr && fuenteSeleccionada !== 'normales' ? 'hover:border-slate-500' : ''
        ]"
      >
        <div v-if="dueloCr" class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-bold text-slate-200">
            Últimos {{ batallasCr.length }} combates (no duelo)
          </span>
          <span
            class="text-[10px] font-extrabold uppercase"
            :class="fuenteSeleccionada === 'normales' ? 'text-blue-300' : 'text-slate-400'"
          >
            {{ fuenteSeleccionada === 'normales' ? 'Seleccionado' : 'Usar Normales' }}
          </span>
        </div>

        <div
          v-for="(b, idx) in batallasCr"
          :key="b.battleTime || idx"
          class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-arena-base border border-arena-border text-xs"
        >
          <div class="min-w-0">
            <span class="font-bold text-white tabular-nums">{{ b.j1_coronas }} - {{ b.j2_coronas }}</span>
            <span class="text-slate-400 ml-1.5 text-[11px]">{{ b.modo_juego || b.type }}</span>
            <span v-if="modoCr === 'prueba' && b.rival_nombre" class="text-sky-300 ml-1.5 text-[11px]">
              vs {{ b.rival_nombre }}
            </span>
            <span v-if="b.empate" class="text-rival ml-1.5 text-[10px] font-bold uppercase">(Empate)</span>
          </div>
          <span class="text-[10px] text-slate-400 shrink-0">{{ formatearHora(b.fechaIso) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
