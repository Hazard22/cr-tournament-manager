<script setup>
import { reactive, ref } from 'vue';
import BaseModal from './BaseModal.vue';
import { inscribirJugador } from '../services/jugadores.js';

const props = defineProps({
  abierto: { type: Boolean, default: false },
  torneoId: { type: Number, required: true },
  registroAbierto: { type: [Boolean, Number], default: false }
});

const emit = defineEmits(['cerrar', 'inscrito', 'aviso']);

const guardando = ref(false);
const form = reactive({
  nombre_real: '',
  nickname: ''
});

async function registrar() {
  guardando.value = true;
  try {
    const data = await inscribirJugador({
      torneo_id: props.torneoId,
      nombre_real: form.nombre_real,
      nickname: form.nickname
    });

    form.nombre_real = '';
    form.nickname = '';
    emit('aviso', data.mensaje || 'Jugador inscrito correctamente');
    emit('inscrito');
    emit('cerrar');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <BaseModal :abierto="abierto" titulo="Inscripción al Torneo" max-width="max-w-sm" :disabled="guardando" @cerrar="$emit('cerrar')">
    <div class="p-4">
      <div v-if="!registroAbierto" class="bg-rival/20 border-2 border-rival rounded-[7px] p-3 text-center space-y-2">
        <div class="sc-title text-xs text-red-300"><i class="fas fa-lock mr-1"></i>Registro Cerrado</div>
        <p class="text-xs text-slate-300">Este torneo ya inició y no admite nuevas inscripciones públicas.</p>
      </div>

      <form v-else @submit.prevent="registrar" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">Tu Nombre</label>
          <input type="text" v-model.trim="form.nombre_real" required placeholder="Ej. Paulino" class="arena-input w-full">
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">Nickname en Clash Royale</label>
          <input type="text" v-model.trim="form.nickname" required placeholder="Ej. pawax1400" class="arena-input w-full">
        </div>
        <button type="submit" :disabled="guardando" class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs py-2.5 w-full">
          <i class="fas mr-1" :class="guardando ? 'fa-spinner fa-spin' : 'fa-check'"></i>
          <span>{{ guardando ? 'Registrando...' : 'Registrarme en la Arena' }}</span>
        </button>
      </form>
    </div>
  </BaseModal>
</template>