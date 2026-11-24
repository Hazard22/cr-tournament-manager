<script setup>
import { ref } from 'vue';

defineProps({
  abierto: { type: Boolean, default: false }
});

const emit = defineEmits(['cerrar', 'autenticado', 'aviso']);

const pinInput = ref('');
const verificando = ref(false);

async function enviarPin() {
  verificando.value = true;
  try {
    const res = await fetch('/api/admin-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: pinInput.value })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      emit('aviso', 'PIN incorrecto', 'error');
      return;
    }

    const pinValido = pinInput.value;
    pinInput.value = '';
    emit('autenticado', pinValido);
    emit('cerrar');
  } catch {
    emit('aviso', 'Error validando PIN', 'error');
  } finally {
    verificando.value = false;
  }
}
</script>

<template>
  <div v-if="abierto" class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
    <form @submit.prevent="enviarPin" class="arena-panel max-w-xs w-full overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between">
        <h3 class="sc-title text-sm text-white">Acceso Admin</h3>
        <button type="button" @click="$emit('cerrar')" class="text-slate-400 hover:text-white font-bold text-sm cursor-pointer">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="p-4 space-y-3">
        <label class="block text-xs font-bold text-slate-300">Ingresa el PIN de administrador:</label>
        <input type="password" v-model="pinInput" required autofocus placeholder="••••"
               class="arena-input w-full text-center text-lg tracking-widest">
        <button type="submit" :disabled="verificando" class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs py-2.5 w-full">
          <i class="fas mr-1" :class="verificando ? 'fa-spinner fa-spin' : 'fa-unlock-alt'"></i>
          <span>{{ verificando ? 'Verificando...' : 'Desbloquear' }}</span>
        </button>
      </div>
    </form>
  </div>
</template>