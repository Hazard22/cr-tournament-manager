<script setup>
import { reactive, ref } from 'vue';

const props = defineProps({
  adminPin: {
    type: String,
    required: true
  }
});

const emit = defineEmits(['volver', 'torneoCreado', 'aviso']);

const guardando = ref(false);

const form = reactive({
  nombre: '',
  formato: 'MIXTO',
  tiene_repechaje: false,
  partido_tercer_lugar: true,
  registro_abierto: true
});

async function crearTorneo() {
  if (!form.nombre.trim()) {
    emit('aviso', 'El nombre del torneo es obligatorio', 'error');
    return;
  }

  guardando.value = true;
  try {
    const res = await fetch('/api/torneos-admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': props.adminPin
      },
      body: JSON.stringify({
        accion: 'crear_torneo',
        ...form
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error creando torneo');

    form.nombre = '';
    emit('aviso', data.mensaje || 'Torneo creado correctamente');
    emit('torneoCreado', Number(data.torneo_id));
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen arena-lobby-bg flex flex-col">
    <!-- Barra superior -->
    <header class="w-full max-w-3xl mx-auto px-4 pt-5 pb-3 flex items-center justify-between gap-3">
      <button
        type="button"
        @click="$emit('volver')"
        class="px-3 py-2 rounded-[7px] bg-arena-card border-2 border-arena-border text-slate-200 hover:text-corona hover:border-corona/60 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
      >
        <i class="fas fa-arrow-left"></i>
        <span>Volver a Torneos</span>
      </button>

      <span class="px-2.5 py-1.5 rounded-[7px] bg-corona/20 border-2 border-corona text-corona text-[11px] font-extrabold uppercase">
        <i class="fas fa-crown mr-1"></i>Solo Admin
      </span>
    </header>

    <!-- Formulario -->
    <main class="w-full max-w-2xl mx-auto px-4 py-4 flex-1">
      <div class="text-center mb-6">
        <h1 class="sc-title text-2xl sm:text-3xl text-white">Crear Nuevo Torneo</h1>
        <p class="text-xs sm:text-sm text-blue-200/80 font-semibold mt-1">
          Configura el formato y las reglas iniciales de la competencia
        </p>
      </div>

      <form @submit.prevent="crearTorneo" class="arena-panel overflow-hidden">
        <div class="arena-panel-header flex items-center gap-2">
          <i class="fas fa-trophy text-corona"></i>
          <h2 class="sc-title text-sm text-white">Datos del Torneo</h2>
        </div>

        <div class="p-5 space-y-5">
          <div>
            <label class="block text-xs font-bold uppercase text-slate-300 mb-1.5">
              Nombre del Torneo *
            </label>
            <input
              v-model.trim="form.nombre"
              type="text"
              required
              maxlength="120"
              placeholder="Ej. Torneo Relámpago #2"
              class="arena-input w-full"
            >
          </div>

          <div>
            <label class="block text-xs font-bold uppercase text-slate-300 mb-1.5">
              Formato de Competencia
            </label>
            <select v-model="form.formato" class="arena-input w-full">
              <option value="MIXTO">Liga + Eliminatoria</option>
              <option value="LIGA">Solo Liga (Todos vs Todos)</option>
              <option value="ELIMINATORIA">Solo Eliminatoria Directa</option>
            </select>
          </div>

          <div class="space-y-2.5 pt-2 border-t-2 border-arena-border text-xs font-semibold text-slate-200">
            <label
              v-if="form.formato === 'MIXTO'"
              class="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-[7px] bg-arena-base border border-arena-border hover:border-slate-600 transition"
            >
              <input type="checkbox" v-model="form.tiene_repechaje" class="accent-corona w-4 h-4">
              <span>Incluir Repechaje (7° vs 10° y 8° vs 9°)</span>
            </label>

            <label
              v-if="form.formato !== 'LIGA'"
              class="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-[7px] bg-arena-base border border-arena-border hover:border-slate-600 transition"
            >
              <input type="checkbox" v-model="form.partido_tercer_lugar" class="accent-corona w-4 h-4">
              <span>Incluir partido por 3er Lugar</span>
            </label>

            <label
              class="flex items-center gap-2.5 cursor-pointer p-2.5 rounded-[7px] bg-arena-base border border-arena-border hover:border-slate-600 transition"
            >
              <input type="checkbox" v-model="form.registro_abierto" class="accent-corona w-4 h-4">
              <span>Abrir link de inscripción pública al crear</span>
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t-2 border-arena-border">
            <button
              type="button"
              @click="$emit('volver')"
              :disabled="guardando"
              class="px-4 py-2.5 rounded-[7px] bg-arena-alt border-2 border-arena-border text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="guardando"
              class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-5 py-2.5 flex items-center gap-2"
            >
              <i class="fas" :class="guardando ? 'fa-spinner fa-spin' : 'fa-plus-circle'"></i>
              <span>{{ guardando ? 'Creando...' : 'Crear Torneo' }}</span>
            </button>
          </div>
        </div>
      </form>
    </main>
  </div>
</template>

<style scoped>
.arena-lobby-bg {
  background:
    radial-gradient(ellipse at 50% 0%, rgba(59, 130, 246, 0.18) 0%, transparent 55%),
    linear-gradient(180deg, #162044 0%, #131B2E 45%, #0f1628 100%);
}
</style>
