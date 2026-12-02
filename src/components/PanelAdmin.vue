<script setup>
import { reactive, ref, computed } from 'vue';
import ControlInscripciones from './ControlInscripciones.vue';
import { crearTorneo as crearTorneoApi, generarFixture as generarFixtureApi } from '../services/torneos.js';

const props = defineProps({
  torneo: { type: Object, required: true },
  totalInscritos: { type: Number, default: 0 },
  totalPartidos: { type: Number, default: 0 },
  adminPin: { type: String, required: true },
  guardando: { type: Boolean, default: false }
});

const emit = defineEmits(['recargar', 'torneoCreado', 'poblarLlaves', 'aviso', 'cambiarTab']);

const cargandoLocal = ref(false);

const formNuevoTorneo = reactive({
  nombre: '',
  formato: 'MIXTO',
  tiene_repechaje: false,
  partido_tercer_lugar: true,
  registro_abierto: true
});

const formFixture = reactive({
  mejor_de: 3,
  modo_juego_inicial: ''
});

const ocupado = computed(() => props.guardando || cargandoLocal.value);

async function crearTorneo() {
  cargandoLocal.value = true;
  try {
    const data = await crearTorneoApi({ ...formNuevoTorneo }, props.adminPin);

    formNuevoTorneo.nombre = '';
    emit('aviso', data.mensaje);
    emit('torneoCreado', Number(data.torneo_id));
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoLocal.value = false;
  }
}

async function generarFixture() {
  cargandoLocal.value = true;
  try {
    const data = await generarFixtureApi(
      {
        torneo_id: props.torneo.id,
        mejor_de_liga: formFixture.mejor_de,
        mejor_de_elim: formFixture.mejor_de,
        mejor_de_rep: 1,
        modo_juego_inicial: formFixture.modo_juego_inicial
      },
      props.adminPin
    );

    emit('aviso', data.mensaje);
    emit('recargar');
    emit('cambiarTab', 'jornadas');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoLocal.value = false;
  }
}
</script>

<template>
  <div class="grid md:grid-cols-2 gap-4">
    <!-- Control de Inscripciones -->
    <ControlInscripciones
      :torneo="torneo"
      :admin-pin="adminPin"
      @actualizado="$emit('recargar')"
      @aviso="(msg, tipo) => $emit('aviso', msg, tipo)"
    />

    <!-- Avance de Fases -->
    <div class="arena-panel p-4 space-y-4">
      <h2 class="sc-title text-sm text-white border-b-2 border-arena-border pb-2">Avance de Fases</h2>
      <p class="text-xs text-slate-300 leading-relaxed">
        Al terminar la liga, pulsa este botón para acomodar automáticamente del <strong>1° al 10° lugar</strong> en el Repechaje y los Cuartos de Final.
      </p>
      <button @click="$emit('poblarLlaves')" :disabled="ocupado" class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs px-4 py-2.5 w-full">
        <i class="fas mr-1" :class="ocupado ? 'fa-spinner fa-spin' : 'fa-sitemap'"></i>
        <span>Generar Llaves de Repechaje y Cuartos</span>
      </button>
    </div>

    <!-- Crear Nuevo Torneo -->
    <div class="arena-panel p-4 space-y-3 md:col-span-2">
      <h2 class="sc-title text-sm text-corona border-b-2 border-arena-border pb-2">Crear Nuevo Torneo</h2>
      <form @submit.prevent="crearTorneo" class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div class="sm:col-span-2">
          <label class="block text-xs font-bold text-slate-300 mb-1">Nombre del Torneo</label>
          <input type="text" v-model.trim="formNuevoTorneo.nombre" required placeholder="Ej. Torneo Relámpago #2" class="arena-input w-full">
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">Formato</label>
          <select v-model="formNuevoTorneo.formato" class="arena-input w-full">
            <option value="MIXTO">Liga + Eliminatoria</option>
            <option value="LIGA">Solo Liga (Todos vs Todos)</option>
            <option value="ELIMINATORIA">Solo Eliminatoria Directa</option>
          </select>
        </div>
        <button type="submit" :disabled="ocupado" class="btn-arcade bg-corona border-corona-dark text-arena-base text-xs py-2.5 px-4">
          <i class="fas mr-1" :class="ocupado ? 'fa-spinner fa-spin' : 'fa-plus-circle'"></i>
          <span>Crear Torneo</span>
        </button>

        <div class="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-300 pt-1">
          <label class="flex items-center gap-2 cursor-pointer" v-if="formNuevoTorneo.formato === 'MIXTO'">
            <input type="checkbox" v-model="formNuevoTorneo.tiene_repechaje" class="accent-corona"> Incluir Repechaje (7° vs 10° y 8° vs 9°)
          </label>
          <label class="flex items-center gap-2 cursor-pointer" v-if="formNuevoTorneo.formato !== 'LIGA'">
            <input type="checkbox" v-model="formNuevoTorneo.partido_tercer_lugar" class="accent-corona"> Incluir partido por 3er Lugar
          </label>
          <label class="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" v-model="formNuevoTorneo.registro_abierto" class="accent-corona"> Abrir link de inscripción pública al crear
          </label>
        </div>
      </form>

      <div v-if="totalPartidos === 0" class="mt-4 pt-4 border-t-2 border-arena-border bg-arena-base p-3 rounded-[7px] space-y-3">
        <div class="sc-title text-xs text-rey">Generar Calendario y Llaves ({{ totalInscritos }} inscritos)</div>
        <div class="grid sm:grid-cols-3 gap-2">
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Sets por serie</label>
            <select v-model.number="formFixture.mejor_de" class="arena-input w-full py-1.5 text-xs">
              <option :value="3">Al mejor de 3 (Bo3)</option>
              <option :value="1">A un solo set (Bo1)</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Modo de juego inicial (opcional)</label>
            <input type="text" v-model.trim="formFixture.modo_juego_inicial" placeholder="Ej. Mazos clásicos" class="arena-input w-full py-1.5 text-xs">
          </div>
          <div class="flex items-end">
            <button type="button" @click="generarFixture" :disabled="ocupado" class="btn-arcade bg-rey border-rey-dark text-white text-xs py-2 px-4 w-full">
              <i class="fas mr-1" :class="ocupado ? 'fa-spinner fa-spin' : 'fa-random'"></i>
              <span>Cerrar Registro y Sortear</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>