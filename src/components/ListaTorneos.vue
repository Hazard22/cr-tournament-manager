<script setup>
import { ref, computed } from 'vue';
import CargandoEmote from './CargandoEmote.vue';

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

function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(fechaIso));
  } catch {
    return '';
  }
}

function temaTorneo(torneo) {
  if (torneo.estado === 'EN_CURSO') {
    return {
      cardClass: 'ticket-gran-duelo',
      eyebrow: 'Contienda por la corona',
      badge: 'En curso',
      badgeClass: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white',
      statusText: 'En curso',
      statusPillClass: 'bg-amber-400/20 border-amber-300/60 text-amber-200',
      iconType: 'shield'
    };
  }
  if (torneo.estado === 'INSCRIPCION') {
    return {
      cardClass: 'ticket-tactica',
      eyebrow: 'Inscripciones abiertas',
      badge: '¡Abierto!',
      badgeClass: 'bg-gradient-to-r from-rose-500 to-red-600 text-white',
      statusText: 'Inscripción',
      statusPillClass: 'bg-emerald-400/20 border-emerald-300/60 text-emerald-200',
      iconType: 'star'
    };
  }
  return {
    cardClass: 'ticket-trofeos',
    eyebrow: 'Torneo concluido',
    badge: null,
    badgeClass: '',
    statusText: 'Finalizado',
    statusPillClass: 'bg-sky-950/60 border-sky-300/40 text-sky-100',
    iconType: 'trophy'
  };
}

function labelFormato(formato) {
  if (formato === 'MIXTO') return 'Liga + Eliminatoria';
  if (formato === 'ELIMINATORIA') return 'Eliminatoria Directa';
  if (formato === 'LIGA') return 'Liga Todos vs Todos';
  return formato || 'Torneo';
}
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
      <!-- Título estilo Clash Royale -->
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
        <!-- Torneos Activos / Inscripciones -->
        <section v-if="torneosActivos.length > 0" class="space-y-4">
          <div
            v-for="t in torneosActivos"
            :key="t.id"
            class="ticket-wrapper"
          >
            <button
              type="button"
              @click="$emit('seleccionarTorneo', Number(t.id))"
              class="cr-ticket group w-full text-left cursor-pointer"
              :class="temaTorneo(t).cardClass"
            >
              <!-- Panel izquierdo principal -->
              <div class="cr-ticket-main">
                <div class="cr-ticket-texture"></div>
                <div class="relative z-10 flex flex-col justify-between h-full gap-3">
                  <div>
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                      <span class="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-amber-300 drop-shadow">
                        <i class="fas fa-crown text-[10px]"></i>
                        {{ temaTorneo(t).eyebrow }}
                      </span>
                      <span class="text-[10px] font-bold text-white/60">•</span>
                      <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-white/80">
                        {{ labelFormato(t.formato) }}
                      </span>
                    </div>

                    <h2 class="sc-title text-base sm:text-xl text-white leading-snug group-hover:text-amber-100 transition-colors">
                      {{ t.nombre }}
                    </h2>
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wide backdrop-blur-xs"
                      :class="temaTorneo(t).statusPillClass"
                    >
                      <span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
                      {{ temaTorneo(t).statusText }}
                    </span>

                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums">
                      <i class="fas fa-users text-corona text-[10px]"></i>
                      {{ t.total_jugadores || 0 }} jugadores
                    </span>

                    <span
                      v-if="Number(t.total_partidos) > 0"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums"
                    >
                      <i class="fas fa-shield-alt text-sky-300 text-[10px]"></i>
                      {{ t.partidos_jugados || 0 }}/{{ t.total_partidos }} duelos
                    </span>

                    <span
                      v-if="t.creado_en"
                      class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/35 border border-white/10 text-[11px] font-bold text-white/75"
                    >
                      {{ formatearFecha(t.creado_en) }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Costura / perforación del ticket -->
              <div class="cr-ticket-seam" aria-hidden="true"></div>

              <!-- Talón derecho con emblema -->
              <div class="cr-ticket-stub">
                <span
                  v-if="temaTorneo(t).badge"
                  class="cr-ticket-ribbon"
                  :class="temaTorneo(t).badgeClass"
                >
                  {{ temaTorneo(t).badge }}
                </span>

                <div class="cr-emblem-wrap group-hover:scale-105 transition-transform duration-200">
                  <!-- Escudo con corona (EN_CURSO) -->
                  <svg v-if="temaTorneo(t).iconType === 'shield'" viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
                    <defs>
                      <linearGradient id="shieldGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#fde68a" />
                        <stop offset="50%" stop-color="#f59e0b" />
                        <stop offset="100%" stop-color="#b45309" />
                      </linearGradient>
                    </defs>
                    <path d="M32 6L54 15V31C54 44.5 44.5 54.5 32 58C19.5 54.5 10 44.5 10 31V15L32 6Z" fill="url(#shieldGold)" stroke="#fff7ed" stroke-width="2.5" />
                    <path d="M32 13L47 19.5V30.5C47 40.5 40.5 48 32 51C23.5 48 17 40.5 17 30.5V19.5L32 13Z" fill="#fffbeb" />
                    <path d="M22 36L20 25L27 29.5L32 22L37 29.5L44 25L42 36H22ZM22 38.5H42V41.5H22V38.5Z" fill="#d97706" />
                  </svg>

                  <!-- Estrella dorada (INSCRIPCION) -->
                  <svg v-else viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
                    <defs>
                      <linearGradient id="starGold" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#fef08a" />
                        <stop offset="55%" stop-color="#f59e0b" />
                        <stop offset="100%" stop-color="#b45309" />
                      </linearGradient>
                    </defs>
                    <path d="M32 6L39.5 19.5L54.5 22L44 33L46.5 48L32 41L17.5 48L20 33L9.5 22L24.5 19.5L32 6Z" fill="url(#starGold)" stroke="#fef9c3" stroke-width="2.5" stroke-linejoin="round" />
                  </svg>
                </div>

                <span class="text-[10px] font-extrabold uppercase tracking-wider text-white/80 flex items-center gap-1 mt-1">
                  Entrar <i class="fas fa-chevron-right text-[9px]"></i>
                </span>
              </div>
            </button>
          </div>
        </section>

        <!-- Divisor de Historial si hay ambos grupos -->
        <div v-if="torneosActivos.length > 0 && torneosFinalizados.length > 0" class="flex items-center gap-3 pt-2">
          <div class="h-0.5 flex-1 bg-gradient-to-r from-transparent to-slate-600/70"></div>
          <h3 class="sc-title text-sm sm:text-base text-slate-200 tracking-wide px-2">
            Historial de Torneos
          </h3>
          <div class="h-0.5 flex-1 bg-gradient-to-l from-transparent to-slate-600/70"></div>
        </div>

        <!-- Torneos Finalizados -->
        <section v-if="torneosFinalizados.length > 0" class="space-y-4">
          <div
            v-for="t in torneosFinalizados"
            :key="t.id"
            class="ticket-wrapper"
          >
            <button
              type="button"
              @click="$emit('seleccionarTorneo', Number(t.id))"
              class="cr-ticket group w-full text-left cursor-pointer"
              :class="temaTorneo(t).cardClass"
            >
              <div class="cr-ticket-main">
                <div class="cr-ticket-texture"></div>
                <div class="relative z-10 flex flex-col justify-between h-full gap-3">
                  <div>
                    <div class="flex flex-wrap items-center gap-2 mb-1">
                      <span class="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-sky-200 drop-shadow">
                        <i class="fas fa-trophy text-[10px] text-amber-300"></i>
                        {{ temaTorneo(t).eyebrow }}
                      </span>
                      <span class="text-[10px] font-bold text-white/50">•</span>
                      <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-white/80">
                        {{ labelFormato(t.formato) }}
                      </span>
                    </div>

                    <h2 class="sc-title text-base sm:text-xl text-white leading-snug group-hover:text-sky-100 transition-colors">
                      {{ t.nombre }}
                    </h2>
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <span
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wide"
                      :class="temaTorneo(t).statusPillClass"
                    >
                      <i class="fas fa-check-circle text-[10px]"></i>
                      {{ temaTorneo(t).statusText }}
                    </span>

                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums">
                      <i class="fas fa-users text-corona text-[10px]"></i>
                      {{ t.total_jugadores || 0 }} jugadores
                    </span>

                    <span
                      v-if="t.creado_en"
                      class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/35 border border-white/10 text-[11px] font-bold text-white/75"
                    >
                      {{ formatearFecha(t.creado_en) }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="cr-ticket-seam" aria-hidden="true"></div>

              <div class="cr-ticket-stub">
                <div class="cr-emblem-wrap group-hover:scale-105 transition-transform duration-200">
                  <!-- Trofeo dorado (FINALIZADO) -->
                  <svg viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
                    <defs>
                      <linearGradient id="trophyGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="#fef08a" />
                        <stop offset="50%" stop-color="#f59e0b" />
                        <stop offset="100%" stop-color="#b45309" />
                      </linearGradient>
                    </defs>
                    <path d="M18 12H46V26C46 34.5 39.8 41 32 41C24.2 41 18 34.5 18 26V12Z" fill="url(#trophyGold)" stroke="#fef9c3" stroke-width="2" />
                    <path d="M18 16H11C11 24 14 28 18 29" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />
                    <path d="M46 16H53C53 24 50 28 46 29" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />
                    <rect x="28" y="40" width="8" height="9" fill="#d97706" />
                    <rect x="20" y="49" width="24" height="6" rx="2.5" fill="url(#trophyGold)" stroke="#fef9c3" stroke-width="1.5" />
                  </svg>
                </div>

                <span class="text-[10px] font-extrabold uppercase tracking-wider text-white/85 flex items-center gap-1 mt-1">
                  Ver <i class="fas fa-chevron-right text-[9px]"></i>
                </span>
              </div>
            </button>
          </div>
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

.ticket-wrapper {
  filter: drop-shadow(0 8px 16px rgba(5, 10, 24, 0.55));
}

.cr-ticket {
  position: relative;
  display: flex;
  align-items: stretch;
  min-height: 132px;
  border-radius: 16px;
  overflow: hidden;
  border: 2.5px solid rgba(255, 255, 255, 0.25);
  transition: transform 0.16s ease, filter 0.16s ease, border-color 0.16s ease;
}

.cr-ticket:hover {
  transform: translateY(-2px);
  filter: brightness(1.06);
}

.cr-ticket:active {
  transform: translateY(1px);
}

/* Muescas circulares en los bordes izquierdo y derecho */
.cr-ticket::before,
.cr-ticket::after {
  content: "";
  position: absolute;
  top: 50%;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background-color: #131B2E;
  transform: translateY(-50%);
  z-index: 20;
  box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.35);
}

.cr-ticket::before {
  left: -9px;
}

.cr-ticket::after {
  right: -9px;
}

.cr-ticket-main {
  position: relative;
  flex: 1 1 72%;
  padding: 1rem 1.25rem 1rem 1.35rem;
  overflow: hidden;
}

.cr-ticket-texture {
  position: absolute;
  inset: 0;
  opacity: 0.14;
  pointer-events: none;
  background-image: radial-gradient(rgba(255, 255, 255, 0.85) 1.2px, transparent 1.2px);
  background-size: 12px 12px;
}

/* Costura vertical con muescas arriba y abajo */
.cr-ticket-seam {
  position: relative;
  width: 2px;
  flex-shrink: 0;
  background: repeating-linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0.35) 0px,
    rgba(255, 255, 255, 0.35) 5px,
    transparent 5px,
    transparent 10px
  );
  box-shadow: -1px 0 6px rgba(0, 0, 0, 0.35);
}

.cr-ticket-seam::before,
.cr-ticket-seam::after {
  content: "";
  position: absolute;
  left: 50%;
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background-color: #131B2E;
  transform: translateX(-50%);
  z-index: 20;
}

.cr-ticket-seam::before {
  top: -9px;
}

.cr-ticket-seam::after {
  bottom: -9px;
}

.cr-ticket-stub {
  position: relative;
  flex: 0 0 28%;
  min-width: 102px;
  max-width: 170px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 0.65rem;
  overflow: hidden;
}

.cr-ticket-ribbon {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  z-index: 15;
}

/* Tema 1: EN_CURSO (Gran Duelo - Acero y Oro) */
.ticket-gran-duelo {
  border-color: #fbbf24;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.ticket-gran-duelo .cr-ticket-main {
  background: linear-gradient(135deg, #27344d 0%, #3d4d6d 55%, #4f6185 100%);
}

.ticket-gran-duelo .cr-ticket-stub {
  background: linear-gradient(155deg, #cbd5e1 0%, #94a3b8 48%, #64748b 100%);
}

.ticket-gran-duelo .cr-ticket-stub span:last-child {
  color: #0f172a;
}

/* Tema 2: INSCRIPCION (Táctica Royale - Azul Violeta) */
.ticket-tactica {
  border-color: #818cf8;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.ticket-tactica .cr-ticket-main {
  background: linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #6d28d9 100%);
}

.ticket-tactica .cr-ticket-stub {
  background: linear-gradient(155deg, #a5b4fc 0%, #818cf8 60%, #6366f1 100%);
}

/* Tema 3: FINALIZADO (Camino de Trofeos - Azul Cielo Real) */
.ticket-trofeos {
  border-color: #38bdf8;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
}

.ticket-trofeos .cr-ticket-main {
  background: linear-gradient(135deg, #1d4ed8 0%, #0284c7 60%, #0ea5e9 100%);
}

.ticket-trofeos .cr-ticket-stub {
  background: linear-gradient(155deg, #7dd3fc 0%, #38bdf8 55%, #0284c7 100%);
}

@media (max-width: 480px) {
  .cr-ticket {
    min-height: 118px;
  }

  .cr-ticket-main {
    padding: 0.8rem 0.8rem 0.8rem 0.95rem;
  }

  .cr-ticket-stub {
    flex: 0 0 86px;
    min-width: 86px;
    padding: 1.4rem 0.4rem 0.55rem;
  }

  .cr-ticket-ribbon {
    top: 5px;
    right: 5px;
    padding: 1px 6px;
    font-size: 9px;
  }

  .cr-emblem-wrap svg {
    width: 2.75rem;
    height: 2.75rem;
  }
}
</style>
