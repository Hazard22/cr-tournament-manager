<script setup>
import { reactive, ref, computed, watch } from 'vue';

const props = defineProps({
  partido: { type: Object, default: null },
  adminPin: { type: String, required: true }
});

const emit = defineEmits(['cerrar', 'guardado', 'aviso']);

const guardando = ref(false);
const buscandoCr = ref(false);
const batallasCr = ref([]);
const dueloCr = ref(null);
const fuenteSeleccionada = ref('');
const modoCr = ref('');

const form = reactive({
  s1_j1: null, s1_j2: null,
  s2_j1: null, s2_j2: null,
  s3_j1: null, s3_j2: null,
  modo_juego: ''
});

watch(
  () => props.partido,
  (p) => {
    batallasCr.value = [];
    dueloCr.value = null;
    fuenteSeleccionada.value = '';
    modoCr.value = '';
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

function formatearHora(fechaIso) {
  if (!fechaIso) return '';
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(fechaIso));
  } catch {
    return '';
  }
}

function aplicarSetsAlFormulario(sets, modoJuegoFallback = '') {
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

  const modo = sets[0]?.modo_juego || modoJuegoFallback;
  if (modo) {
    form.modo_juego = modo;
  }
}

function seleccionarFuenteCr(fuente) {
  if (fuente === 'duelo' && dueloCr.value) {
    fuenteSeleccionada.value = 'duelo';
    const setsDuelo = (dueloCr.value.sets || []).filter(s => !s.empate);
    aplicarSetsAlFormulario(
      setsDuelo.length > 0 ? setsDuelo : dueloCr.value.sets || [],
      dueloCr.value.modo_juego
    );
    return;
  }

  if (fuente === 'normales' && batallasCr.value.length > 0) {
    fuenteSeleccionada.value = 'normales';
    const maxSets = props.partido?.mejor_de === 1 ? 1 : 3;
    const setsNormales = batallasCr.value.filter(b => !b.empate).slice(-maxSets);
    aplicarSetsAlFormulario(setsNormales);
  }
}

async function buscarEnClashRoyale() {
  if (!props.partido?.id) return;
  buscandoCr.value = true;
  try {
    const res = await fetch(`/api/partido-battlelog?partido_id=${props.partido.id}`, {
      headers: { 'x-admin-pin': props.adminPin }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error consultando Clash Royale');

    batallasCr.value = data.batallas || [];
    dueloCr.value = data.dueloReciente || null;
    modoCr.value = data.modo || '';
    fuenteSeleccionada.value = '';

    if (dueloCr.value && batallasCr.value.length > 0) {
      const ultimaNormal = batallasCr.value[batallasCr.value.length - 1];
      const dueloMasReciente = dueloCr.value.timestamp >= (ultimaNormal?.timestamp || 0);
      seleccionarFuenteCr(dueloMasReciente ? 'duelo' : 'normales');
    } else if (dueloCr.value) {
      seleccionarFuenteCr('duelo');
    } else if (batallasCr.value.length > 0) {
      const sets = data.setsSugeridos || [];
      fuenteSeleccionada.value = 'normales';
      aplicarSetsAlFormulario(sets);
    }

    emit('aviso', data.mensaje || 'Batallas obtenidas de Clash Royale');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    buscandoCr.value = false;
  }
}

async function guardar(limpiar = false) {
  guardando.value = true;
  try {
    const res = await fetch('/api/partido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': props.adminPin },
      body: JSON.stringify({
        partido_id: props.partido.id,
        set1_j1_coronas: form.s1_j1,
        set1_j2_coronas: form.s1_j2,
        set2_j1_coronas: form.s2_j1,
        set2_j2_coronas: form.s2_j2,
        set3_j1_coronas: resumenSerie.value.es2a0 ? null : form.s3_j1,
        set3_j2_coronas: resumenSerie.value.es2a0 ? null : form.s3_j2,
        modo_juego: form.modo_juego,
        limpiar
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error guardando partido');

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
  <div v-if="partido" class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto">
    <div class="arena-panel max-w-lg w-full overflow-hidden my-auto">
      <div class="arena-panel-header flex items-center justify-between">
        <h3 class="sc-title text-sm text-white">Registrar Coronas por Set</h3>
        <button @click="$emit('cerrar')" :disabled="guardando" class="text-slate-400 hover:text-white font-bold text-sm cursor-pointer">
          <i class="fas fa-times"></i>
        </button>
      </div>

      <div class="p-4 space-y-4">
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
        <div class="bg-arena-base p-3 rounded-[7px] border-2 border-arena-border space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-xs font-bold text-slate-300">
              <i class="fas fa-bolt text-corona mr-1"></i>
              Importar resultado desde Battlelog
            </div>
            <button
              type="button"
              @click="buscarEnClashRoyale"
              :disabled="buscandoCr || guardando"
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
              @click="seleccionarFuenteCr('duelo')"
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
              @click="seleccionarFuenteCr('normales')"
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
    </div>
  </div>
</template>