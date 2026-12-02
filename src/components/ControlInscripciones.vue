<script setup>
import { reactive, ref, computed } from 'vue';
import { inscribirJugador, toggleRegistroTorneo } from '../services/jugadores.js';

const props = defineProps({
  torneo: {
    type: Object,
    required: true
  },
  adminPin: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['actualizado', 'aviso']);

const cargandoInscripcion = ref(false);
const formManual = reactive({
  nombre_real: '',
  nickname: ''
});

const enlacePublico = computed(() => `${window.location.origin}/?torneo=${props.torneo.id}&registro=1`);

function copiarEnlace() {
  navigator.clipboard.writeText(enlacePublico.value);
  emit('aviso', 'Enlace de inscripción copiado al portapapeles');
}

async function toggleRegistro() {
  cargandoInscripcion.value = true;
  try {
    const data = await toggleRegistroTorneo(props.torneo.id, !props.torneo.registro_abierto, props.adminPin);

    emit('aviso', data.registro_abierto ? 'Inscripciones abiertas' : 'Inscripciones cerradas');
    emit('actualizado');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoInscripcion.value = false;
  }
}

async function agregarManual() {
  if (!formManual.nombre_real.trim() || !formManual.nickname.trim()) return;
  cargandoInscripcion.value = true;
  try {
    const data = await inscribirJugador(
      {
        torneo_id: props.torneo.id,
        nombre_real: formManual.nombre_real.trim(),
        nickname: formManual.nickname.trim()
      },
      props.adminPin
    );

    formManual.nombre_real = '';
    formManual.nickname = '';
    emit('aviso', data.mensaje || 'Jugador inscrito');
    emit('actualizado');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoInscripcion.value = false;
  }
}
</script>

<template>
  <div class="arena-panel p-4 space-y-4">
    <h2 class="sc-title text-sm text-white border-b-2 border-arena-border pb-2 flex items-center gap-2">
      <i class="fas fa-user-plus text-corona"></i>
      <span>Control de Inscripciones</span>
    </h2>

    <div class="grid md:grid-cols-2 gap-4 items-start">
      <div class="space-y-3 min-w-0">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-arena-base p-3 rounded-[7px] border-2 border-arena-border">
          <div class="min-w-0">
            <div class="text-sm font-bold text-white">Registro público por enlace</div>
            <div class="text-xs text-slate-400">
              {{ torneo?.registro_abierto ? 'Cualquier amigo puede anotarse' : 'Cerrado (solo tú puedes agregar)' }}
            </div>
          </div>
          <button
            type="button"
            @click="toggleRegistro"
            :disabled="cargandoInscripcion"
            class="btn-arcade text-xs px-3.5 py-2 text-white shrink-0 w-full sm:w-auto"
            :class="torneo?.registro_abierto ? 'bg-rival border-rival-dark' : 'bg-rey border-rey-dark'"
          >
            <i class="fas mr-1" :class="cargandoInscripcion ? 'fa-spinner fa-spin' : (torneo?.registro_abierto ? 'fa-lock' : 'fa-unlock')"></i>
            <span>{{ torneo?.registro_abierto ? 'Cerrar Registro' : 'Abrir Registro' }}</span>
          </button>
        </div>

        <div class="text-xs bg-arena-alt p-2.5 rounded border border-arena-border flex items-center justify-between gap-2 min-w-0">
          <span class="truncate text-slate-300 min-w-0 flex-1">{{ enlacePublico }}</span>
          <button
            type="button"
            @click="copiarEnlace"
            class="px-2.5 py-1.5 rounded bg-arena-base border border-arena-border font-bold text-corona shrink-0 cursor-pointer hover:border-corona/60"
          >
            <i class="fas fa-copy mr-1"></i>Copiar Link
          </button>
        </div>
      </div>

      <form @submit.prevent="agregarManual" class="space-y-2.5 bg-arena-base p-3 rounded-[7px] border-2 border-arena-border">
        <div class="text-xs font-extrabold uppercase text-slate-300">Agregar jugador manualmente</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            v-model.trim="formManual.nombre_real"
            placeholder="Nombre (ej. Carlos)"
            required
            class="arena-input"
          >
          <input
            type="text"
            v-model.trim="formManual.nickname"
            placeholder="Nickname en CR"
            required
            class="arena-input"
          >
        </div>
        <button
          type="submit"
          :disabled="cargandoInscripcion"
          class="btn-arcade bg-rey border-rey-dark text-white text-xs px-4 py-2 w-full"
        >
          <i class="fas mr-1" :class="cargandoInscripcion ? 'fa-spinner fa-spin' : 'fa-plus'"></i>
          <span>Agregar al Torneo</span>
        </button>
      </form>
    </div>
  </div>
</template>
