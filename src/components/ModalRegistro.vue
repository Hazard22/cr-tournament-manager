<script setup>
import { reactive, ref } from 'vue';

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
    const res = await fetch('/api/inscripcion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        torneo_id: props.torneoId,
        nombre_real: form.nombre_real,
        nickname: form.nickname
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'No se pudo completar el registro');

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
  <div v-if="abierto" class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
    <div class="arena-panel max-w-sm w-full overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between">
        <h3 class="sc-title text-sm text-white">Inscripción al Torneo</h3>
        <button @click="$emit('cerrar')" class="text-slate-400 hover:text-white font-bold text-sm cursor-pointer">
          <i class="fas fa-times"></i>
        </button>
      </div>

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
    </div>
  </div>
</template>