<script setup>
import { onMounted, onUnmounted } from 'vue';

const props = defineProps({
  abierto: { type: Boolean, default: false },
  titulo: { type: String, required: true },
  icono: { type: String, default: '' },
  maxWidth: { type: String, default: 'max-w-md' },
  disabled: { type: Boolean, default: false }
});

const emit = defineEmits(['cerrar']);

function intentarCerrar() {
  if (!props.disabled) emit('cerrar');
}

function alPresionarTecla(e) {
  if (e.key === 'Escape' && props.abierto) {
    intentarCerrar();
  }
}

onMounted(() => window.addEventListener('keydown', alPresionarTecla));
onUnmounted(() => window.removeEventListener('keydown', alPresionarTecla));
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto"
    @click.self="intentarCerrar"
  >
    <div class="arena-panel w-full overflow-hidden my-auto" :class="maxWidth">
      <div class="arena-panel-header flex items-center justify-between">
        <div class="flex items-center gap-2 min-w-0">
          <i v-if="icono" :class="icono" class="text-corona shrink-0"></i>
          <h3 class="sc-title text-sm text-white truncate">{{ titulo }}</h3>
        </div>
        <button
          type="button"
          @click="intentarCerrar"
          :disabled="disabled"
          class="text-slate-400 hover:text-white font-bold text-sm p-1 cursor-pointer shrink-0"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>

      <slot />
    </div>
  </div>
</template>
