<script setup>
import { computed } from 'vue';

const props = defineProps({
  tabActiva: {
    type: String,
    required: true
  },
  esAdmin: {
    type: Boolean,
    default: false
  },
  torneoFinalizado: {
    type: Boolean,
    default: false
  }
});

defineEmits(['cambiarTab', 'volverLista']);

const items = computed(() => {
  const base = [];

  if (props.torneoFinalizado) {
    base.push({ id: 'resumen', label: 'Resumen', shortLabel: 'Resumen', icon: 'fa-trophy' });
  }

  base.push(
    { id: 'tabla', label: 'Tabla Posiciones', shortLabel: 'Tabla', icon: 'fa-list-ol' },
    { id: 'jornadas', label: 'Jornadas', shortLabel: 'Jornadas', icon: 'fa-shield-alt' },
    { id: 'brackets', label: 'Eliminatorias', shortLabel: 'Eliminatorias', icon: 'fa-sitemap' }
  );

  if (props.esAdmin) {
    base.push({ id: 'gestionar', label: 'Gestionar', shortLabel: 'Gestionar', icon: 'fa-sliders-h' });
  }

  return base;
});
</script>

<template>
  <!-- Menú Lateral (Escritorio) -->
  <aside
    aria-label="Navegación principal"
    class="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen bg-arena-card border-r-2 border-arena-border select-none"
  >
    <div class="px-4 py-4 border-b-2 border-arena-border flex items-center gap-3">
      <img
        src="/ico/android-chrome-192x192.png"
        alt="Logo"
        class="w-10 h-10 rounded-[7px] border-2 border-corona object-cover shrink-0"
      >
      <div class="min-w-0">
        <span class="sc-title text-sm text-white leading-tight block truncate">CR Manager</span>
        <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Arena Torneo</span>
      </div>
    </div>

    <nav class="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
      <button
        type="button"
        @click="$emit('volverLista')"
        class="w-full flex items-center gap-3 px-3 py-2 mb-3 rounded-[7px] border-2 border-arena-border bg-arena-alt/60 text-slate-200 hover:text-corona hover:border-corona/60 transition-colors cursor-pointer text-left"
      >
        <i class="fas fa-arrow-left w-5 text-center text-sm text-corona shrink-0"></i>
        <span class="sc-title text-xs tracking-wide truncate">Lista de torneos</span>
      </button>

      <p class="px-3 mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
        Navegación
      </p>

      <button
        v-for="item in items"
        :key="item.id"
        @click="$emit('cambiarTab', item.id)"
        :aria-current="tabActiva === item.id ? 'page' : undefined"
        class="w-full flex items-center gap-3 px-3 py-2.5 rounded-[7px] border-2 transition-colors cursor-pointer text-left"
        :class="tabActiva === item.id
          ? 'bg-arena-base border-corona/70 text-corona shadow-inner'
          : 'border-transparent text-slate-300 hover:text-white hover:bg-arena-alt/70'"
      >
        <i class="fas w-5 text-center text-sm shrink-0" :class="item.icon"></i>
        <span class="sc-title text-xs tracking-wide truncate">{{ item.label }}</span>
        <span
          v-if="tabActiva === item.id"
          class="ml-auto w-2 h-2 rounded-full bg-corona shrink-0"
        ></span>
      </button>
    </nav>

    <div class="px-4 py-3 border-t-2 border-arena-border text-xs">
      <div v-if="esAdmin" class="flex items-center gap-2 text-corona font-bold uppercase">
        <i class="fas fa-crown"></i>
        <span>Modo Admin Activo</span>
      </div>
      <div v-else class="flex items-center gap-2 font-semibold text-slate-400">
        <i class="fas fa-trophy text-corona/80"></i>
        <span>Vista Participante</span>
      </div>
    </div>
  </aside>

  <!-- Barra de Acciones Inferior (Móvil) -->
  <nav
    aria-label="Navegación móvil"
    class="md:hidden fixed bottom-0 inset-x-0 z-40 bg-arena-card/95 backdrop-blur-md border-t-2 border-arena-border shadow-[0_-6px_20px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)]"
  >
    <div class="flex items-stretch justify-around max-w-lg mx-auto h-16 px-1">
      <button
        v-for="item in items"
        :key="item.id"
        @click="$emit('cambiarTab', item.id)"
        :aria-current="tabActiva === item.id ? 'page' : undefined"
        class="relative flex-1 flex flex-col items-center justify-center gap-1 min-w-0 px-1 py-1.5 cursor-pointer transition-colors"
        :class="tabActiva === item.id ? 'text-corona' : 'text-slate-400 hover:text-slate-200'"
      >
        <span
          v-if="tabActiva === item.id"
          class="absolute top-0 w-10 h-1 rounded-b-full bg-corona"
        ></span>
        <span
          class="flex items-center justify-center w-11 h-7 rounded-full transition-colors"
          :class="tabActiva === item.id ? 'bg-corona/15' : ''"
        >
          <i class="fas text-base" :class="item.icon"></i>
        </span>
        <span class="text-[11px] font-bold leading-none truncate max-w-full">
          {{ item.shortLabel }}
        </span>
      </button>
    </div>
  </nav>
</template>

