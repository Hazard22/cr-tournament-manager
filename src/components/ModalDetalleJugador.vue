<script setup>
import { ref, watch } from 'vue';
import BaseModal from './BaseModal.vue';
import { actualizarJugador } from '../services/jugadores.js';
import { formatearFecha } from '../utils/fechas.js';

const props = defineProps({
  jugador: {
    type: Object,
    default: null
  },
  adminPin: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['cerrar', 'guardado', 'aviso']);

const guardando = ref(false);
const form = ref({
  id: null,
  nombre_real: '',
  nickname: '',
  player_tag: ''
});

watch(
  () => props.jugador,
  (j) => {
    if (!j) return;
    form.value = {
      id: j.id,
      nombre_real: j.nombre_real || '',
      nickname: j.nickname || '',
      player_tag: j.player_tag || ''
    };
  },
  { immediate: true }
);

async function guardarCambios() {
  if (!form.value.nombre_real.trim()) {
    emit('aviso', 'El nombre real es obligatorio', 'error');
    return;
  }
  if (!form.value.player_tag.trim() && !form.value.nickname.trim()) {
    emit('aviso', 'Debes ingresar un Nickname o un Player Tag', 'error');
    return;
  }

  guardando.value = true;
  try {
    const data = await actualizarJugador(
      {
        id: form.value.id,
        nombre_real: form.value.nombre_real.trim(),
        nickname: form.value.nickname.trim(),
        player_tag: form.value.player_tag.trim()
      },
      props.adminPin
    );

    emit('aviso', data.mensaje || 'Jugador actualizado');
    emit('guardado');
    emit('cerrar');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <BaseModal
    :abierto="Boolean(jugador)"
    titulo="Detalles del Jugador"
    icono="fas fa-id-card"
    max-width="max-w-md"
    :disabled="guardando"
    @cerrar="$emit('cerrar')"
  >
    <form v-if="jugador" @submit.prevent="guardarCambios" class="p-4 space-y-4">
        <div class="grid grid-cols-3 gap-2 p-2.5 rounded-[7px] bg-arena-base border border-arena-border text-center">
          <div>
            <div class="text-[10px] font-bold uppercase text-slate-400">ID</div>
            <div class="text-xs font-extrabold text-slate-200 tabular-nums">#{{ jugador.id }}</div>
          </div>
          <div>
            <div class="text-[10px] font-bold uppercase text-slate-400">Duelos</div>
            <div class="text-xs font-extrabold text-corona tabular-nums">
              {{ jugador.victorias || 0 }}G / {{ jugador.partidos_jugados || 0 }}J
            </div>
          </div>
          <div>
            <div class="text-[10px] font-bold uppercase text-slate-400">Inscrito</div>
            <div class="text-xs font-bold text-slate-200">{{ formatearFecha(jugador.registrado_en, '—') }}</div>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold uppercase text-slate-300 mb-1">
            Nombre Real *
          </label>
          <input
            v-model="form.nombre_real"
            type="text"
            maxlength="80"
            required
            placeholder="Ej. Carlos Pérez"
            class="arena-input w-full"
          >
        </div>

        <div>
          <label class="block text-xs font-bold uppercase text-slate-300 mb-1">
            Nickname {{ form.player_tag.trim() ? '(se tomará de Clash Royale)' : '*' }}
          </label>
          <input
            v-model="form.nickname"
            type="text"
            maxlength="80"
            :required="!form.player_tag.trim()"
            placeholder="Ej. HazardCR"
            class="arena-input w-full"
          >
        </div>

        <div>
          <label class="block text-xs font-bold uppercase text-slate-300 mb-1">
            Player Tag (Clash Royale)
          </label>
          <input
            v-model="form.player_tag"
            type="text"
            maxlength="20"
            placeholder="Ej. #2PP0Y9Q"
            class="arena-input w-full font-mono uppercase"
          >
        </div>

        <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-arena-border">
          <button
            type="button"
            @click="$emit('cerrar')"
            :disabled="guardando"
            class="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 rounded-[7px] bg-arena-alt border-2 border-arena-border text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            :disabled="guardando"
            class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-4 py-2.5 sm:py-2 w-full sm:w-auto flex items-center justify-center gap-1.5"
          >
            <i class="fas" :class="guardando ? 'fa-spinner fa-spin' : 'fa-save'"></i>
            <span>{{ guardando ? 'Guardando...' : 'Guardar Cambios' }}</span>
          </button>
        </div>
    </form>
  </BaseModal>
</template>
