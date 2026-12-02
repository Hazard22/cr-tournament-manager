<script setup>
import { reactive, ref, computed, watch } from 'vue';
import BaseModal from './BaseModal.vue';
import BattlelogSync from './BattlelogSync.vue';
import { guardarPartido } from '../services/partidos.js';

const props = defineProps({
  partido: { type: Object, default: null },
  adminPin: { type: String, required: true }
});

const emit = defineEmits(['cerrar', 'guardado', 'aviso']);

const guardando = ref(false);

const form = reactive({
  s1_j1: null, s1_j2: null,
  s2_j1: null, s2_j2: null,
  s3_j1: null, s3_j2: null,
  modo_juego: ''
});

watch(
  () => props.partido,
  (p) => {
    if (!p) return;
    form.s1_j1 = p.set1_j1_coronas ?? null;
    form.s1_j2 = p.set1_j2_coronas ?? null;
    form.s2_j1 = p.set2_j1_coronas ?? null;
    form.s2_j2 = p.set2_j2_coronas ?? null;
    form.s3_j1 = p.set3_j1_coronas ?? null;
    form.s3_j2 = p.set3_j2_coronas ?? null;
    form.modo_juego = p.modo_juego || '';
  },
  { immediate: true }
);

function ganadorDeSet(c1, c2) {
  if (c1 === null || c2 === null || c1 === c2) return null;
  return c1 > c2 ? 1 : 2;
}

const resumenSerie = computed(() => {
  const g1 = ganadorDeSet(form.s1_j1, form.s1_j2);
  const g2 = ganadorDeSet(form.s2_j1, form.s2_j2);
  const g3 = ganadorDeSet(form.s3_j1, form.s3_j2);
  const wins1 = [g1, g2, g3].filter(g => g === 1).length;
  const wins2 = [g1, g2, g3].filter(g => g === 2).length;
  const es2a0 = props.partido?.mejor_de === 3 && ((g1 === 1 && g2 === 1) || (g1 === 2 && g2 === 2));
  return { wins1, wins2, es2a0 };
});

const setsVisibles = computed(() => {
  if (!props.partido) return [];
  if (props.partido.mejor_de === 1) return [1];
  return resumenSerie.value.es2a0 ? [1, 2] : [1, 2, 3];
});

function elegirCoronas(numSet, jugadorNum, coronas) {
  const key = `s${numSet}_j${jugadorNum}`;
  form[key] = form[key] === coronas ? null : coronas;

  if (resumenSerie.value.es2a0) {
    form.s3_j1 = null;
    form.s3_j2 = null;
  }
}

function aplicarSetsDesdeBattlelog({ sets, modoJuego }) {
  if (!sets || sets.length === 0) return;

  form.s1_j1 = sets[0]?.j1_coronas ?? null;
  form.s1_j2 = sets[0]?.j2_coronas ?? null;
  form.s2_j1 = sets[1]?.j1_coronas ?? null;
  form.s2_j2 = sets[1]?.j2_coronas ?? null;
  form.s3_j1 = sets[2]?.j1_coronas ?? null;
  form.s3_j2 = sets[2]?.j2_coronas ?? null;

  if (resumenSerie.value.es2a0) {
    form.s3_j1 = null;
    form.s3_j2 = null;
  }

  if (modoJuego) {
    form.modo_juego = modoJuego;
  }
}

async function guardar(limpiar = false) {
  guardando.value = true;
  try {
    await guardarPartido(
      {
        partido_id: props.partido.id,
        set1_j1_coronas: form.s1_j1,
        set1_j2_coronas: form.s1_j2,
        set2_j1_coronas: form.s2_j1,
        set2_j2_coronas: form.s2_j2,
        set3_j1_coronas: resumenSerie.value.es2a0 ? null : form.s3_j1,
        set3_j2_coronas: resumenSerie.value.es2a0 ? null : form.s3_j2,
        modo_juego: form.modo_juego,
        limpiar
      },
      props.adminPin
    );

    emit('aviso', limpiar ? 'Partido reiniciado a pendiente' : 'Resultado y coronas guardados');
    emit('guardado');
    emit('cerrar');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <BaseModal
    :abierto="Boolean(partido)"
    titulo="Registrar Coronas por Set"
    max-width="max-w-lg"
    :disabled="guardando"
    @cerrar="$emit('cerrar')"
  >
    <div v-if="partido" class="p-4 space-y-4">
        <!-- Marcador global en vivo -->
        <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-arena-base p-3 rounded-[7px] border-2 border-arena-border text-center">
          <div>
            <div class="text-[11px] font-extrabold uppercase text-rey">Jugador 1</div>
            <div class="font-bold text-white text-sm truncate">{{ partido.j1_nick }}</div>
          </div>
          <div class="px-3 py-1 rounded bg-arena-card border border-arena-border tabular-nums">
            <div class="sc-title text-base text-corona">{{ resumenSerie.wins1 }} - {{ resumenSerie.wins2 }}</div>
            <div class="text-[10px] text-slate-400 uppercase font-bold">Sets</div>
          </div>
          <div>
            <div class="text-[11px] font-extrabold uppercase text-rival">Jugador 2</div>
            <div class="font-bold text-white text-sm truncate">{{ partido.j2_nick }}</div>
          </div>
        </div>

        <!-- Sincronizar desde Clash Royale -->
        <BattlelogSync
          :partido-id="partido.id"
          :mejor-de="partido.mejor_de"
          :admin-pin="adminPin"
          :disabled="guardando"
          @aplicar-sets="aplicarSetsDesdeBattlelog"
          @aviso="(msg, tipo) => $emit('aviso', msg, tipo)"
        />

        <!-- Modo de Juego -->
        <div>
          <label class="block text-xs font-extrabold uppercase text-slate-300 mb-1">Modo de Juego</label>
          <input type="text" v-model="form.modo_juego" placeholder="Ej. Mazos clásicos, Espejo, Elección..." class="arena-input w-full">
        </div>

        <!-- Captura de coronas (0 a 3) por Set -->
        <div class="space-y-2.5">
          <div v-for="numSet in setsVisibles" :key="numSet"
               class="bg-arena-base p-3 rounded-[7px] border-2 border-arena-border space-y-2">
            <div class="flex items-center justify-between text-xs font-extrabold uppercase">
              <span class="text-slate-300">
                <i class="fas fa-crown text-corona mr-1"></i>
                {{ partido.mejor_de === 1 ? 'Resultado Final (1 Set)' : `Set ${numSet}` }}
              </span>
              <span v-if="form[`s${numSet}_j1`] !== null && form[`s${numSet}_j1`] === form[`s${numSet}_j2`]"
                    class="text-rival text-[11px]">
                No puede empatar
              </span>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <!-- Coronas J1 -->
              <div class="space-y-1">
                <div class="text-[11px] font-bold text-blue-300 truncate">{{ partido.j1_nick }}</div>
                <div class="grid grid-cols-4 gap-1 tabular-nums">
                  <button v-for="c in [0, 1, 2, 3]" :key="c" type="button"
                          @click="elegirCoronas(numSet, 1, c)"
                          class="py-1.5 rounded-[5px] text-xs font-extrabold border-2 transition-colors cursor-pointer"
                          :class="form[`s${numSet}_j1`] === c ? 'bg-rey border-blue-300 text-white' : 'bg-arena-card border-arena-border text-slate-300 hover:border-slate-500'">
                    {{ c }}
                  </button>
                </div>
              </div>

              <!-- Coronas J2 -->
              <div class="space-y-1">
                <div class="text-[11px] font-bold text-red-300 truncate">{{ partido.j2_nick }}</div>
                <div class="grid grid-cols-4 gap-1 tabular-nums">
                  <button v-for="c in [0, 1, 2, 3]" :key="c" type="button"
                          @click="elegirCoronas(numSet, 2, c)"
                          class="py-1.5 rounded-[5px] text-xs font-extrabold border-2 transition-colors cursor-pointer"
                          :class="form[`s${numSet}_j2`] === c ? 'bg-rival border-red-300 text-white' : 'bg-arena-card border-arena-border text-slate-300 hover:border-slate-500'">
                    {{ c }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Botones -->
        <div class="flex items-center justify-between gap-2 pt-2 border-t-2 border-arena-border">
          <button type="button" @click="guardar(true)" :disabled="guardando"
                  class="px-3 py-2 rounded-[6px] bg-arena-base border-2 border-arena-border text-xs font-bold text-slate-400 hover:text-rival cursor-pointer">
            <i class="fas fa-undo mr-1"></i>Limpiar
          </button>
          <div class="flex gap-2">
            <button type="button" @click="$emit('cerrar')" :disabled="guardando"
                    class="px-3 py-2 rounded-[6px] bg-arena-alt border-2 border-arena-border text-xs font-bold text-slate-200 cursor-pointer">
              Cancelar
            </button>
            <button type="button" @click="guardar(false)" :disabled="guardando"
                    class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-4 py-2">
              <i class="fas mr-1" :class="guardando ? 'fa-spinner fa-spin' : 'fa-save'"></i>
              <span>{{ guardando ? 'Guardando...' : 'Guardar' }}</span>
            </button>
          </div>
        </div>
      </div>
  </BaseModal>
</template>