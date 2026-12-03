<script setup>
import { ref, watch } from 'vue';
import AdminJugadores from './AdminJugadores.vue';
import BaseModal from './BaseModal.vue';
import { cancelarTorneo } from '../services/torneos.js';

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

const seccion = ref('menu');
const modalCancelar = ref(false);
const cancelando = ref(false);

watch(() => props.torneo?.id, () => {
  seccion.value = 'menu';
  modalCancelar.value = false;
});

async function confirmarCancelacion() {
  cancelando.value = true;
  try {
    const data = await cancelarTorneo(props.torneo.id, props.adminPin);
    modalCancelar.value = false;
    emit('aviso', data.mensaje || 'Torneo cancelado');
    emit('actualizado');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cancelando.value = false;
  }
}
</script>

<template>
  <!-- Subvista: Administración de Jugadores -->
  <div v-if="seccion === 'jugadores'" class="space-y-4">
    <div>
      <button
        type="button"
        @click="seccion = 'menu'"
        class="px-3 py-2 rounded-[7px] bg-arena-card border-2 border-arena-border text-slate-200 hover:text-corona hover:border-corona/60 text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
      >
        <i class="fas fa-arrow-left"></i>
        <span>Volver a Gestionar</span>
      </button>
    </div>

    <AdminJugadores
      :torneo="torneo"
      :admin-pin="adminPin"
      @actualizado="$emit('actualizado')"
      @aviso="(texto, tipo) => $emit('aviso', texto, tipo)"
    />
  </div>

  <!-- Menú principal de Gestionar -->
  <div v-else class="space-y-4">
    <div class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <i class="fas fa-sliders-h text-corona"></i>
          <h2 class="sc-title text-sm sm:text-base text-white">Gestionar Torneo</h2>
        </div>
        <span class="text-xs font-bold text-slate-400 truncate max-w-[180px] sm:max-w-none">
          {{ torneo.nombre }}
        </span>
      </div>

      <div class="p-4 grid sm:grid-cols-2 gap-4">
        <!-- Opción 1: Jugadores -->
        <button
          type="button"
          @click="seccion = 'jugadores'"
          class="group text-left p-4 rounded-[9px] bg-arena-base border-2 border-arena-border hover:border-rey transition cursor-pointer flex items-start gap-3.5"
        >
          <div class="w-11 h-11 rounded-[8px] bg-rey/20 border-2 border-rey/60 flex items-center justify-center text-sky-300 shrink-0 group-hover:scale-105 transition-transform">
            <i class="fas fa-users-cog text-lg"></i>
          </div>
          <div class="min-w-0 flex-1">
            <div class="sc-title text-sm text-white group-hover:text-sky-200 transition-colors">
              Jugadores
            </div>
            <p class="text-xs text-slate-400 mt-1 leading-relaxed">
              Administra inscripciones, enlace público, tags de Clash Royale y detalles de los participantes.
            </p>
            <span class="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-sky-300 mt-2.5">
              <span>Abrir gestión</span>
              <i class="fas fa-chevron-right text-[10px]"></i>
            </span>
          </div>
        </button>

        <!-- Opción 2: Cancelar Torneo (remarcada en rojo) -->
        <button
          type="button"
          @click="modalCancelar = true"
          :disabled="torneo.estado === 'CA'"
          class="group text-left p-4 rounded-[9px] border-2 transition flex items-start gap-3.5"
          :class="torneo.estado === 'CA'
            ? 'bg-arena-base/50 border-arena-border opacity-55 cursor-not-allowed'
            : 'bg-rival/15 border-rival/80 hover:bg-rival/25 hover:border-red-400 cursor-pointer'"
        >
          <div class="w-11 h-11 rounded-[8px] bg-rival/25 border-2 border-rival flex items-center justify-center text-red-300 shrink-0 group-hover:scale-105 transition-transform">
            <i class="fas fa-ban text-lg"></i>
          </div>
          <div class="min-w-0 flex-1">
            <div class="sc-title text-sm text-red-200">
              {{ torneo.estado === 'CA' ? 'Torneo Cancelado' : 'Cancelar Torneo' }}
            </div>
            <p class="text-xs text-red-200/75 mt-1 leading-relaxed">
              {{ torneo.estado === 'CA'
                ? 'Este torneo ya se encuentra marcado como cancelado.'
                : 'Cierra las inscripciones y cambia el estado del torneo a Cancelado.' }}
            </p>
            <span
              v-if="torneo.estado !== 'CA'"
              class="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-red-300 mt-2.5"
            >
              <span>Cancelar torneo</span>
              <i class="fas fa-exclamation-triangle text-[10px]"></i>
            </span>
          </div>
        </button>
      </div>
    </div>

    <!-- Modal de confirmación para cancelar torneo -->
    <BaseModal
      :abierto="modalCancelar"
      titulo="Cancelar Torneo"
      max-width="max-w-md"
      :deshabilitar-cierre="cancelando"
      @cerrar="modalCancelar = false"
    >
      <template #icono>
        <i class="fas fa-exclamation-triangle text-rival"></i>
      </template>

      <div class="p-4 space-y-4">
        <div class="p-3 rounded-[7px] bg-rival/15 border-2 border-rival/60 text-xs text-red-100 leading-relaxed">
          ¿Estás seguro de cancelar <strong>{{ torneo.nombre }}</strong>? Se cerrará el registro público y el torneo pasará al estado <strong>Cancelado</strong>.
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-arena-border">
          <button
            type="button"
            @click="modalCancelar = false"
            :disabled="cancelando"
            class="px-3.5 py-2 rounded-[7px] bg-arena-alt border-2 border-arena-border text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            Volver
          </button>
          <button
            type="button"
            @click="confirmarCancelacion"
            :disabled="cancelando"
            class="btn-arcade bg-rival border-rival-dark text-white text-xs px-4 py-2 flex items-center gap-1.5"
          >
            <i class="fas" :class="cancelando ? 'fa-spinner fa-spin' : 'fa-ban'"></i>
            <span>{{ cancelando ? 'Cancelando...' : 'Sí, Cancelar Torneo' }}</span>
          </button>
        </div>
      </div>
    </BaseModal>
  </div>
</template>
