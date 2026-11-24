<script setup>
defineProps({
  notificacion: {
    type: Object,
    required: true 
  }
});

defineEmits(['cerrar']);
</script>

<template>
  <Transition name="toast">
    <div v-if="notificacion.texto"
         role="alert"
         class="fixed top-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] p-3.5 rounded-[8px] border-2 shadow-lg backdrop-blur-xs text-sm font-bold flex items-center justify-between gap-3"
         :class="notificacion.tipo === 'error'
           ? 'bg-arena-card/95 border-rival text-red-200'
           : 'bg-arena-card/95 border-rey text-blue-100'">
      <div class="flex items-center gap-2.5">
        <i class="fas text-base shrink-0"
           :class="notificacion.tipo === 'error' ? 'fa-exclamation-triangle text-rival' : 'fa-check-circle text-corona'"></i>
        <span class="leading-snug">{{ notificacion.texto }}</span>
      </div>
      <button @click="$emit('cerrar')"
              aria-label="Cerrar notificación"
              class="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded cursor-pointer shrink-0">
        <i class="fas fa-times"></i>
      </button>
    </div>
  </Transition>
</template>