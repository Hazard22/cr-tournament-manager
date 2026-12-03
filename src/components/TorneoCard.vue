<script setup>
import { computed } from 'vue';
import { formatearFecha } from '../utils/fechas.js';

const props = defineProps({
  torneo: {
    type: Object,
    required: true
  }
});

defineEmits(['seleccionar']);

const tema = computed(() => {
  const estado = props.torneo.estado;
  const descripcion = props.torneo.estado_descripcion;

  if (estado === 'EC') {
    return {
      cardClass: 'ticket-gran-duelo',
      eyebrow: 'Contienda por la corona',
      eyebrowIcon: 'fas fa-crown',
      eyebrowClass: 'text-amber-300',
      badge: descripcion || 'En curso',
      badgeClass: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white',
      statusText: descripcion || 'En curso',
      statusPillClass: 'bg-amber-400/20 border-amber-300/60 text-amber-200',
      iconType: 'shield',
      actionText: 'Entrar',
      finalizado: false
    };
  }
  if (estado === 'IN') {
    return {
      cardClass: 'ticket-tactica',
      eyebrow: 'Inscripciones abiertas',
      eyebrowIcon: 'fas fa-crown',
      eyebrowClass: 'text-amber-300',
      badge: '¡Abierto!',
      badgeClass: 'bg-gradient-to-r from-rose-500 to-red-600 text-white',
      statusText: descripcion || 'Inscripción',
      statusPillClass: 'bg-emerald-400/20 border-emerald-300/60 text-emerald-200',
      iconType: 'star',
      actionText: 'Entrar',
      finalizado: false
    };
  }
  if (estado === 'CA') {
    return {
      cardClass: 'ticket-trofeos',
      eyebrow: 'Torneo cancelado',
      eyebrowIcon: 'fas fa-ban text-red-300',
      eyebrowClass: 'text-red-200',
      badge: null,
      badgeClass: '',
      statusText: descripcion || 'Cancelado',
      statusPillClass: 'bg-red-950/70 border-red-400/50 text-red-200',
      iconType: 'trophy',
      actionText: 'Ver',
      finalizado: true
    };
  }
  return {
    cardClass: 'ticket-trofeos',
    eyebrow: 'Torneo concluido',
    eyebrowIcon: 'fas fa-trophy text-amber-300',
    eyebrowClass: 'text-sky-200',
    badge: null,
    badgeClass: '',
    statusText: descripcion || 'Finalizado',
    statusPillClass: 'bg-sky-950/60 border-sky-300/40 text-sky-100',
    iconType: 'trophy',
    actionText: 'Ver',
    finalizado: true
  };
});

function labelFormato(formato) {
  if (formato === 'MIXTO') return 'Liga + Eliminatoria';
  if (formato === 'ELIMINATORIA') return 'Eliminatoria Directa';
  if (formato === 'LIGA') return 'Liga Todos vs Todos';
  return formato || 'Torneo';
}
</script>

<template>
  <div class="ticket-wrapper">
    <button
      type="button"
      @click="$emit('seleccionar', Number(torneo.id))"
      class="cr-ticket group w-full text-left cursor-pointer"
      :class="tema.cardClass"
    >
      <!-- Panel izquierdo principal -->
      <div class="cr-ticket-main">
        <div class="cr-ticket-texture"></div>
        <div class="relative z-10 flex flex-col justify-between h-full gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span
                class="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider drop-shadow"
                :class="tema.eyebrowClass"
              >
                <i :class="[tema.eyebrowIcon, 'text-[10px]']"></i>
                {{ tema.eyebrow }}
              </span>
              <span class="text-[10px] font-bold text-white/60">•</span>
              <span class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-white/80">
                {{ labelFormato(torneo.formato) }}
              </span>
            </div>

            <h2
              class="sc-title text-base sm:text-xl text-white leading-snug transition-colors"
              :class="tema.finalizado ? 'group-hover:text-sky-100' : 'group-hover:text-amber-100'"
            >
              {{ torneo.nombre }}
            </h2>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-extrabold uppercase tracking-wide backdrop-blur-xs"
              :class="tema.statusPillClass"
            >
              <i v-if="tema.finalizado" class="fas fa-check-circle text-[10px]"></i>
              <span v-else class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
              {{ tema.statusText }}
            </span>

            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums">
              <i class="fas fa-users text-corona text-[10px]"></i>
              {{ torneo.total_jugadores || 0 }} jugadores
            </span>

            <span
              v-if="!tema.finalizado && Number(torneo.total_partidos) > 0"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 border border-white/15 text-[11px] font-bold text-white/90 tabular-nums"
            >
              <i class="fas fa-shield-alt text-sky-300 text-[10px]"></i>
              {{ torneo.partidos_jugados || 0 }}/{{ torneo.total_partidos }} duelos
            </span>

            <span
              v-if="torneo.creado_en"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/35 border border-white/10 text-[11px] font-bold text-white/75"
            >
              {{ formatearFecha(torneo.creado_en) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Costura / perforación del ticket -->
      <div class="cr-ticket-seam" aria-hidden="true"></div>

      <!-- Talón derecho con emblema -->
      <div class="cr-ticket-stub">
        <span
          v-if="tema.badge"
          class="cr-ticket-ribbon"
          :class="tema.badgeClass"
        >
          {{ tema.badge }}
        </span>

        <div class="cr-emblem-wrap group-hover:scale-105 transition-transform duration-200">
          <!-- Escudo con corona (EN_CURSO) -->
          <svg v-if="tema.iconType === 'shield'" viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient :id="`shieldGold-${torneo.id}`" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fde68a" />
                <stop offset="50%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#b45309" />
              </linearGradient>
            </defs>
            <path d="M32 6L54 15V31C54 44.5 44.5 54.5 32 58C19.5 54.5 10 44.5 10 31V15L32 6Z" :fill="`url(#shieldGold-${torneo.id})`" stroke="#fff7ed" stroke-width="2.5" />
            <path d="M32 13L47 19.5V30.5C47 40.5 40.5 48 32 51C23.5 48 17 40.5 17 30.5V19.5L32 13Z" fill="#fffbeb" />
            <path d="M22 36L20 25L27 29.5L32 22L37 29.5L44 25L42 36H22ZM22 38.5H42V41.5H22V38.5Z" fill="#d97706" />
          </svg>

          <!-- Estrella dorada (INSCRIPCION) -->
          <svg v-else-if="tema.iconType === 'star'" viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient :id="`starGold-${torneo.id}`" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#fef08a" />
                <stop offset="55%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#b45309" />
              </linearGradient>
            </defs>
            <path d="M32 6L39.5 19.5L54.5 22L44 33L46.5 48L32 41L17.5 48L20 33L9.5 22L24.5 19.5L32 6Z" :fill="`url(#starGold-${torneo.id})`" stroke="#fef9c3" stroke-width="2.5" stroke-linejoin="round" />
          </svg>

          <!-- Trofeo dorado (FINALIZADO) -->
          <svg v-else viewBox="0 0 64 64" class="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient :id="`trophyGold-${torneo.id}`" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fef08a" />
                <stop offset="50%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#b45309" />
              </linearGradient>
            </defs>
            <path d="M18 12H46V26C46 34.5 39.8 41 32 41C24.2 41 18 34.5 18 26V12Z" :fill="`url(#trophyGold-${torneo.id})`" stroke="#fef9c3" stroke-width="2" />
            <path d="M18 16H11C11 24 14 28 18 29" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />
            <path d="M46 16H53C53 24 50 28 46 29" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />
            <rect x="28" y="40" width="8" height="9" fill="#d97706" />
            <rect x="20" y="49" width="24" height="6" rx="2.5" :fill="`url(#trophyGold-${torneo.id})`" stroke="#fef9c3" stroke-width="1.5" />
          </svg>
        </div>

        <span class="text-[10px] font-extrabold uppercase tracking-wider text-white/85 flex items-center gap-1 mt-1">
          {{ tema.actionText }} <i class="fas fa-chevron-right text-[9px]"></i>
        </span>
      </div>
    </button>
  </div>
</template>

<style scoped>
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
