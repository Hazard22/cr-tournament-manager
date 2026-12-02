<script setup>
import { ref, computed } from 'vue';
import CargandoEmote from './CargandoEmote.vue';
import TorneoCard from './TorneoCard.vue';

const props = defineProps({
  torneos: {
    type: Array,
    default: () => []
  },
  cargando: {
    type: Boolean,
    default: false
  },
  esAdmin: {
    type: Boolean,
    default: false
  }
});

defineEmits(['seleccionarTorneo', 'crearTorneo', 'refrescar', 'abrirPin', 'cerrarAdmin']);

const anioSeleccionado = ref('TODOS');

function obtenerAnio(torneo) {
  if (torneo.anio) return Number(torneo.anio);
  if (torneo.creado_en) return new Date(torneo.creado_en).getFullYear();
  return new Date().getFullYear();
}

const aniosDisponibles = computed(() => {
  const mapa = new Map();
  for (const t of props.torneos) {
    const anio = obtenerAnio(t);
    mapa.set(anio, (mapa.get(anio) || 0) + 1);
  }
  return Array.from(mapa.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([anio, total]) => ({ anio, total }));
});

const torneosFiltrados = computed(() => {
  if (anioSeleccionado.value === 'TODOS') return props.torneos;
  return props.torneos.filter(t => obtenerAnio(t) === Number(anioSeleccionado.value));
});

const torneosActivos = computed(() =>
  torneosFiltrados.value.filter(t => t.estado === 'EN_CURSO' || t.estado === 'INSCRIPCION')
);

const torneosFinalizados = computed(() =>
  torneosFiltrados.value.filter(t => t.estado === 'FINALIZADO')
);
</script>

<template>
  <div class="min-h-screen arena-lobby-bg flex flex-col">
    <!-- Barra superior compacta -->
    <header class="w-full max-w-4xl mx-auto px-4 pt-5 pb-2 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <img
          src="/ico/android-chrome-192x192.png"
          alt="CR Manager"
          class="w-9 h-9 rounded-[8px] border-2 border-corona object-cover shadow-md"
        >
        <span class="sc-title text-xs sm:text-sm text-slate-200 tracking-wider">CRT Manager</span>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="$emit('refrescar')"
          :disabled="cargando"
          title="Actualizar torneos"
          class="px-3 py-1.5 rounded-[7px] bg-arena-card/90 border-2 border-arena-border text-slate-300 hover:text-white hover:border-slate-500 text-xs transition cursor-pointer"
        >
          <i class="fas fa-sync-alt" :class="{ 'fa-spin text-corona': cargando }"></i>
        </button>

        <button
          v-if="!esAdmin"
          @click="$emit('abrirPin')"
          class="btn-arcade bg-arena-alt border-slate-900 text-slate-200 text-xs px-3 py-1.5 flex items-center gap-1.5"
        >
          <i class="fas fa-lock text-[11px]"></i>
          <span>Admin</span>
        </button>

        <div v-else class="flex items-center gap-1.5">
          <button
            type="button"
            @click="$emit('crearTorneo')"
            class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-3 py-1.5 flex items-center gap-1.5"
          >
            <i class="fas fa-plus-circle text-[11px]"></i>
            <span>Nuevo Torneo</span>
          </button>
          <span class="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-[7px] bg-corona/20 border-2 border-corona text-corona text-[11px] font-extrabold uppercase">
            <i class="fas fa-crown mr-1"></i>Admin
          </span>
          <button
            @click="$emit('cerrarAdmin')"
            title="Cerrar sesión admin"
            class="px-2.5 py-1.5 rounded-[7px] bg-arena-card border-2 border-arena-border text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            <i class="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </div>
    </header>

    <!-- Contenido principal -->
    <main class="w-full max-w-3xl mx-auto px-4 pt-2 pb-14 flex-1">
      <div class="text-center mb-6">
        <h1 class="sc-title text-2xl sm:text-4xl text-white tracking-wide drop-shadow-[0_4px_0_rgba(0,0,0,0.65)]">
          Torneos
        </h1>
        <p class="text-xs sm:text-sm text-blue-200/80 font-semibold mt-1.5">
          Selecciona un torneo para ver la tabla, jornadas y llaves
        </p>
      </div>

      <!-- Filtro por Año -->
      <div class="mb-6 flex flex-col items-center gap-2">
        <div
          role="tablist"
          aria-label="Filtrar torneos por año"
          class="max-w-full overflow-x-auto inline-flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-xl bg-arena-card/85 border-2 border-arena-border/90 shadow-lg backdrop-blur-sm"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="anioSeleccionado === 'TODOS'"
            @click="anioSeleccionado = 'TODOS'"
            class="shrink-0 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide transition cursor-pointer flex items-center gap-1.5"
            :class="anioSeleccionado === 'TODOS'
              ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 shadow-[0_2px_0_#92400e]'
              : 'text-slate-300 hover:text-white hover:bg-arena-alt/70'"
          >
            <i class="fas fa-layer-group text-[11px]"></i>
            <span>Todos</span>
            <span
              class="px-1.5 py-0.5 rounded-full text-[10px] tabular-nums"
              :class="anioSeleccionado === 'TODOS' ? 'bg-slate-950/20 text-slate-950' : 'bg-arena-base text-slate-300'"
            >
              {{ torneos.length }}
            </span>
          </button>

          <button
            v-for="item in aniosDisponibles"
            :key="item.anio"
            type="button"
            role="tab"
            :aria-selected="anioSeleccionado === item.anio"
            @click="anioSeleccionado = item.anio"
            class="shrink-0 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wide transition cursor-pointer flex items-center gap-1.5 tabular-nums"
            :class="anioSeleccionado === item.anio
              ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-slate-950 shadow-[0_2px_0_#92400e]'
              : 'text-slate-300 hover:text-white hover:bg-arena-alt/70'"
          >
            <i class="far fa-calendar-alt text-[11px]"></i>
            <span>{{ item.anio }}</span>
            <span
              class="px-1.5 py-0.5 rounded-full text-[10px]"
              :class="anioSeleccionado === item.anio ? 'bg-slate-950/20 text-slate-950' : 'bg-arena-base text-slate-300'"
            >
              {{ item.total }}
            </span>
          </button>
        </div>
      </div>

      <!-- Estado de carga -->
      <CargandoEmote v-if="cargando" />

      <!-- Sin resultados -->
      <div
        v-else-if="torneosFiltrados.length === 0"
        class="arena-panel p-8 text-center"
      >
        <i class="fas fa-trophy text-3xl text-slate-500 mb-3"></i>
        <p class="sc-title text-base text-slate-200">No hay torneos en {{ anioSeleccionado === 'TODOS' ? 'la arena' : anioSeleccionado }}</p>
        <p class="text-xs text-slate-400 mt-1">Prueba seleccionando otro año en el filtro superior.</p>
      </div>

      <!-- Lista de Tickets -->
      <div v-else class="space-y-6">
        <section v-if="torneosActivos.length > 0" class="space-y-4">
          <TorneoCard
            v-for="t in torneosActivos"
            :key="t.id"
            :torneo="t"
            @seleccionar="id => $emit('seleccionarTorneo', id)"
          />
        </section>

        <div v-if="torneosActivos.length > 0 && torneosFinalizados.length > 0" class="flex items-center gap-3 pt-2">
          <div class="h-0.5 flex-1 bg-gradient-to-r from-transparent to-slate-600/70"></div>
          <h3 class="sc-title text-sm sm:text-base text-slate-200 tracking-wide px-2">
            Historial de Torneos
          </h3>
          <div class="h-0.5 flex-1 bg-gradient-to-l from-transparent to-slate-600/70"></div>
        </div>

        <section v-if="torneosFinalizados.length > 0" class="space-y-4">
          <TorneoCard
            v-for="t in torneosFinalizados"
            :key="t.id"
            :torneo="t"
            @seleccionar="id => $emit('seleccionarTorneo', id)"
          />
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.arena-lobby-bg {
  background:
    radial-gradient(ellipse at 50% 0%, rgba(59, 130, 246, 0.18) 0%, transparent 55%),
    linear-gradient(180deg, #162044 0%, #131B2E 45%, #0f1628 100%);
}
</style>
