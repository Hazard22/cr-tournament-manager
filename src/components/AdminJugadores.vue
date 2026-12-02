<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { listarJugadoresAdmin } from '../services/jugadores.js';
import CargandoEmote from './CargandoEmote.vue';
import ControlInscripciones from './ControlInscripciones.vue';
import ModalDetalleJugador from './ModalDetalleJugador.vue';

const props = defineProps({
  torneo: {
    type: Object,
    required: true
  },
  adminPin: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['actualizado', 'aviso']);

const jugadores = ref([]);
const cargando = ref(false);
const busqueda = ref('');
const jugadorSeleccionado = ref(null);

const jugadoresFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase();
  if (!q) return jugadores.value;
  return jugadores.value.filter(j =>
    (j.nickname || '').toLowerCase().includes(q) ||
    (j.nombre_real || '').toLowerCase().includes(q) ||
    (j.player_tag || '').toLowerCase().includes(q)
  );
});

async function cargarJugadores() {
  if (!props.torneo?.id || !props.adminPin) return;
  cargando.value = true;
  try {
    const data = await listarJugadoresAdmin(props.torneo.id, props.adminPin);
    jugadores.value = data.jugadores || [];
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargando.value = false;
  }
}

async function alActualizarInscripciones() {
  await cargarJugadores();
  emit('actualizado');
}

watch(() => props.torneo?.id, cargarJugadores);
onMounted(cargarJugadores);
</script>

<template>
  <div class="space-y-4">
    <ControlInscripciones
      :torneo="torneo"
      :admin-pin="adminPin"
      @actualizado="alActualizarInscripciones"
      @aviso="(msg, tipo) => $emit('aviso', msg, tipo)"
    />

    <!-- Encabezado y Buscador -->
    <div class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="sc-title text-sm sm:text-base text-white flex items-center gap-2">
            <i class="fas fa-users-cog text-corona"></i>
            <span>Jugadores del Torneo</span>
          </h2>
          <p class="text-xs text-slate-400 mt-0.5">
            Administra los datos de los {{ jugadores.length }} participantes inscritos en <strong class="text-slate-200">{{ torneo.nombre }}</strong>
          </p>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <div class="relative flex-1 sm:w-64">
            <i class="fas fa-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input
              v-model="busqueda"
              type="text"
              placeholder="Buscar nick, nombre o #tag..."
              class="arena-input w-full pl-8 pr-8 py-2 sm:py-1.5 text-xs"
            >
            <button
              v-if="busqueda"
              type="button"
              @click="busqueda = ''"
              title="Limpiar búsqueda"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <i class="fas fa-times text-xs"></i>
            </button>
          </div>
          <button
            type="button"
            @click="cargarJugadores"
            :disabled="cargando"
            title="Recargar lista"
            class="px-3 py-2 sm:py-1.5 rounded-[6px] bg-arena-base border-2 border-arena-border text-slate-300 hover:text-white text-xs cursor-pointer shrink-0"
          >
            <i class="fas fa-sync-alt" :class="{ 'fa-spin text-corona': cargando }"></i>
          </button>
        </div>
      </div>

      <!-- Lista / Tabla de Jugadores -->
      <CargandoEmote v-if="cargando" />

      <template v-else>
        <!-- Vista Móvil (Tarjetas sin scroll horizontal) -->
        <div class="md:hidden divide-y divide-arena-border/60">
          <div v-if="jugadoresFiltrados.length === 0" class="py-8 px-4 text-center text-slate-400 text-xs font-semibold">
            No se encontraron jugadores{{ busqueda ? ` para "${busqueda}"` : ' inscritos en este torneo' }}.
          </div>

          <div
            v-for="(j, idx) in jugadoresFiltrados"
            :key="`mob-${j.id}`"
            @click="jugadorSeleccionado = j"
            class="p-3.5 hover:bg-arena-alt/45 active:bg-arena-alt/70 transition-colors space-y-2 cursor-pointer"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xs font-bold text-slate-400 tabular-nums shrink-0">#{{ idx + 1 }}</span>
                <span class="font-extrabold text-white text-sm truncate">{{ j.nickname }}</span>
              </div>
              <button
                type="button"
                @click.stop="jugadorSeleccionado = j"
                class="btn-arcade bg-rey border-rey-dark text-white text-[11px] px-3 py-1.5 inline-flex items-center gap-1.5 shrink-0"
              >
                <i class="fas fa-user-edit"></i>
                <span>Detalles</span>
              </button>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap items-center gap-2 min-w-0">
                <span class="text-slate-300 font-medium truncate">{{ j.nombre_real }}</span>
                <span
                  v-if="j.player_tag"
                  class="inline-flex items-center px-2 py-0.5 rounded bg-arena-base border border-arena-border font-mono text-[11px] font-bold text-sky-300"
                >
                  {{ j.player_tag }}
                </span>
                <span v-else class="text-[11px] italic text-slate-500">Sin tag</span>
              </div>

              <div class="tabular-nums text-[11px] font-bold text-slate-300 shrink-0 bg-arena-base px-2 py-0.5 rounded border border-arena-border">
                <span class="text-corona">{{ j.victorias || 0 }}G</span>
                <span class="text-slate-500"> / </span>
                <span>{{ j.partidos_jugados || 0 }}J</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Vista Escritorio (Tabla) -->
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-arena-base/70 border-b-2 border-arena-border text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-4">#</th>
                <th class="py-3 px-4">Nickname</th>
                <th class="py-3 px-4">Nombre Real</th>
                <th class="py-3 px-4">Player Tag</th>
                <th class="py-3 px-4 text-center">Duelos (G/J)</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-arena-border/60 text-sm">
              <tr v-if="jugadoresFiltrados.length === 0">
                <td colspan="6" class="py-8 text-center text-slate-400 text-xs font-semibold">
                  No se encontraron jugadores{{ busqueda ? ` para "${busqueda}"` : ' inscritos en este torneo' }}.
                </td>
              </tr>

              <tr
                v-for="(j, idx) in jugadoresFiltrados"
                :key="j.id"
                class="hover:bg-arena-alt/45 transition-colors"
              >
                <td class="py-3 px-4 text-xs font-bold text-slate-400 tabular-nums">
                  {{ idx + 1 }}
                </td>
                <td class="py-3 px-4">
                  <span class="font-extrabold text-white">{{ j.nickname }}</span>
                </td>
                <td class="py-3 px-4 text-slate-300 font-medium">
                  {{ j.nombre_real }}
                </td>
                <td class="py-3 px-4">
                  <span
                    v-if="j.player_tag"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-arena-base border border-arena-border font-mono text-xs font-bold text-sky-300"
                  >
                    {{ j.player_tag }}
                  </span>
                  <span v-else class="text-xs italic text-slate-500">Sin tag</span>
                </td>
                <td class="py-3 px-4 text-center tabular-nums text-xs font-bold text-slate-300">
                  <span class="text-corona">{{ j.victorias || 0 }}</span>
                  <span class="text-slate-500"> / </span>
                  <span>{{ j.partidos_jugados || 0 }}</span>
                </td>
                <td class="py-3 px-4 text-right">
                  <button
                    type="button"
                    @click="jugadorSeleccionado = j"
                    class="btn-arcade bg-rey border-rey-dark text-white text-[11px] px-3 py-1.5 inline-flex items-center gap-1.5"
                  >
                    <i class="fas fa-user-edit"></i>
                    <span>Detalles</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <ModalDetalleJugador
      :jugador="jugadorSeleccionado"
      :admin-pin="adminPin"
      @cerrar="jugadorSeleccionado = null"
      @guardado="alActualizarInscripciones"
      @aviso="(msg, tipo) => $emit('aviso', msg, tipo)"
    />
  </div>
</template>
