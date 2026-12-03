<script setup>
defineProps({
  torneo: Object,
  torneosLista: Array,
  torneoIdActual: Number,
  esAdmin: Boolean,
  cargando: Boolean
});

defineEmits([
  'cambiarTorneo',
  'volverLista',
  'refrescar',
  'abrirRegistro',
  'abrirPin',
  'cerrarAdmin'
]);
</script>

<template>
  <header class="bg-arena-card border-b-2 border-arena-border">
    <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <!-- Identidad y Selector -->
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="$emit('volverLista')"
          title="Volver a la lista de torneos"
          aria-label="Volver a la lista de torneos"
          class="md:hidden px-2.5 py-2 rounded-[7px] bg-arena-alt border-2 border-arena-border text-slate-200 hover:text-corona hover:border-corona/60 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <i class="fas fa-arrow-left"></i>
        </button>

        <img src="/ico/android-chrome-192x192.png" alt="Logo"
             class="w-10 h-10 rounded-[7px] border-2 border-corona object-cover shrink-0 md:hidden">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="sc-title text-base sm:text-xl text-white leading-tight">
              {{ torneo?.nombre || 'Cargando Torneo...' }}
            </h1>

            <div v-if="torneosLista.length > 1" class="relative">
              <select :value="torneoIdActual"
                      @change="$emit('cambiarTorneo', Number($event.target.value))"
                      :disabled="cargando"
                      class="arena-input py-1 pl-2.5 pr-7 text-xs font-bold text-corona appearance-none cursor-pointer">
                <option v-for="t in torneosLista" :key="t.id" :value="Number(t.id)">
                  {{ t.nombre }}
                </option>
              </select>
              <i class="fas fa-chevron-down text-[10px] text-corona absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
            </div>
          </div>

          <div class="flex items-center gap-2 mt-1 text-xs font-semibold text-slate-300">
            <span class="px-2 py-0.5 rounded bg-arena-alt border border-arena-border uppercase">
              <i class="fas fa-trophy text-corona mr-1"></i>{{ torneo?.formato || 'MIXTO' }}
            </span>
            <span class="px-2 py-0.5 rounded border uppercase"
                  :class="torneo?.estado === 'EC' ? 'bg-rey/20 border-rey text-blue-300' : (torneo?.estado === 'CA' ? 'bg-rival/20 border-rival text-red-200' : 'bg-arena-alt border-arena-border text-slate-300')">
              {{ torneo?.estado_descripcion || torneo?.estado || '' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Botones de Acción -->
      <div class="flex items-center gap-2">
        <button @click="$emit('refrescar')" :disabled="cargando" title="Refrescar datos"
                class="px-2.5 py-2 rounded-[7px] bg-arena-alt border-2 border-arena-border text-slate-300 hover:text-white text-xs cursor-pointer">
          <i class="fas fa-sync-alt" :class="{ 'fa-spin text-corona': cargando }"></i>
        </button>

        <button v-if="torneo?.registro_abierto" @click="$emit('abrirRegistro')"
                class="btn-arcade bg-rey border-rey-dark text-white text-xs px-3 py-2 flex items-center gap-1.5">
          <i class="fas fa-user-plus"></i><span>Inscribirse</span>
        </button>

        <button v-if="!esAdmin" @click="$emit('abrirPin')"
                class="btn-arcade bg-arena-alt border-slate-900 text-slate-200 text-xs px-3 py-2 flex items-center gap-1.5">
          <i class="fas fa-lock"></i><span>Admin</span>
        </button>

        <div v-else class="flex items-center gap-2">
          <span class="px-2.5 py-1.5 rounded-[6px] bg-corona/20 border-2 border-corona text-corona text-xs font-bold uppercase">
            <i class="fas fa-crown mr-1"></i>Admin
          </span>
          <button @click="$emit('cerrarAdmin')" title="Cerrar sesión admin"
                  class="px-2.5 py-1.5 rounded-[6px] bg-arena-alt border-2 border-arena-border text-xs font-bold text-slate-300 hover:text-white cursor-pointer">
            <i class="fas fa-sign-out-alt"></i>
          </button>
        </div>
      </div>
    </div>
  </header>
</template>