<script setup>
import { ref } from 'vue';
import BaseModal from './BaseModal.vue';
import { verificarAdminPin } from '../services/torneos.js';

defineProps({
  abierto: { type: Boolean, default: false }
});

const emit = defineEmits(['cerrar', 'autenticado', 'aviso']);

const pinInput = ref('');
const verificando = ref(false);

async function enviarPin() {
  verificando.value = true;
  try {
    const data = await verificarAdminPin(pinInput.value);
    if (!data.ok) {
      emit('aviso', 'PIN incorrecto', 'error');
      return;
    }

    const pinValido = pinInput.value;
    pinInput.value = '';
    emit('autenticado', pinValido);
    emit('cerrar');
  } catch {
    emit('aviso', 'PIN incorrecto', 'error');
  } finally {
    verificando.value = false;
  }
}
</script>

<template>
  <BaseModal :abierto="abierto" titulo="Acceso Admin" max-width="max-w-xs" :disabled="verificando" @cerrar="$emit('cerrar')">
    <form @submit.prevent="enviarPin" class="p-4 space-y-3">
      <label class="block text-xs font-bold text-slate-300">Ingresa el PIN de administrador:</label>
      <input type="password" v-model="pinInput" required autofocus placeholder="••••"
             class="arena-input w-full text-center text-lg tracking-widest">
      <button type="submit" :disabled="verificando" class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs py-2.5 w-full">
        <i class="fas mr-1" :class="verificando ? 'fa-spinner fa-spin' : 'fa-unlock-alt'"></i>
        <span>{{ verificando ? 'Verificando...' : 'Desbloquear' }}</span>
      </button>
    </form>
  </BaseModal>
</template>