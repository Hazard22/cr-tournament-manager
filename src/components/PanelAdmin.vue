<script setup>
import { reactive, ref, computed } from 'vue';

const props = defineProps({
  torneo: { type: Object, required: true },
  totalInscritos: { type: Number, default: 0 },
  totalPartidos: { type: Number, default: 0 },
  adminPin: { type: String, required: true },
  guardando: { type: Boolean, default: false }
});

const emit = defineEmits(['recargar', 'torneoCreado', 'poblarLlaves', 'aviso', 'cambiarTab']);

const cargandoLocal = ref(false);

const formManual = reactive({
  nombre_real: '',
  nickname: ''
});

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

const enlacePublico = computed(() => `${window.location.origin}/?torneo=${props.torneo.id}&registro=1`);
const ocupado = computed(() => props.guardando || cargandoLocal.value);

function copiarEnlace() {
  navigator.clipboard.writeText(enlacePublico.value);
  emit('aviso', 'Enlace de inscripción copiado al portapapeles');
}

async function toggleRegistro() {
  cargandoLocal.value = true;
  try {
    const res = await fetch('/api/inscripcion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': props.adminPin },
      body: JSON.stringify({
        accion: 'toggle_registro',
        torneo_id: props.torneo.id,
        registro_abierto: !props.torneo.registro_abierto
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error cambiando estado de registro');

    emit('aviso', data.registro_abierto ? 'Inscripciones abiertas' : 'Inscripciones cerradas');
    emit('recargar');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoLocal.value = false;
  }
}

async function agregarManual() {
  cargandoLocal.value = true;
  try {
    const res = await fetch('/api/inscripcion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': props.adminPin },
      body: JSON.stringify({
        torneo_id: props.torneo.id,
        nombre_real: formManual.nombre_real,
        nickname: formManual.nickname
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error inscribiendo jugador');

    formManual.nombre_real = '';
    formManual.nickname = '';
    emit('aviso', data.mensaje || 'Jugador inscrito');
    emit('recargar');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoLocal.value = false;
  }
}

async function crearTorneo() {
  cargandoLocal.value = true;
  try {
    const res = await fetch('/api/torneos-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': props.adminPin },
      body: JSON.stringify({ accion: 'crear_torneo', ...formNuevoTorneo })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error creando torneo');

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
    const res = await fetch('/api/torneos-admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': props.adminPin },
      body: JSON.stringify({
        accion: 'generar_fixture',
        torneo_id: props.torneo.id,
        mejor_de_liga: formFixture.mejor_de,
        mejor_de_elim: formFixture.mejor_de,
        mejor_de_rep: 1,
        modo_juego_inicial: formFixture.modo_juego_inicial
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error generando calendario');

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
    <div class="arena-panel p-4 space-y-4">
      <h2 class="sc-title text-sm text-white border-b-2 border-arena-border pb-2">Control de Inscripciones</h2>

      <div class="flex items-center justify-between bg-arena-base p-3 rounded-[7px] border-2 border-arena-border">
        <div>
          <div class="text-sm font-bold text-white">Registro público por enlace</div>
          <div class="text-xs text-slate-400">
            {{ torneo?.registro_abierto ? 'Cualquier amigo puede anotarse' : 'Cerrado (solo tú puedes agregar)' }}
          </div>
        </div>
        <button @click="toggleRegistro" :disabled="ocupado" class="btn-arcade text-xs px-3.5 py-2 text-white"
                :class="torneo?.registro_abierto ? 'bg-rival border-rival-dark' : 'bg-rey border-rey-dark'">
          <i class="fas mr-1" :class="ocupado ? 'fa-spinner fa-spin' : (torneo?.registro_abierto ? 'fa-lock' : 'fa-unlock')"></i>
          <span>{{ torneo?.registro_abierto ? 'Cerrar Registro' : 'Abrir Registro' }}</span>
        </button>
      </div>

      <div class="text-xs bg-arena-alt p-2.5 rounded border border-arena-border flex items-center justify-between gap-2">
        <span class="truncate text-slate-300">{{ enlacePublico }}</span>
        <button @click="copiarEnlace" class="px-2.5 py-1 rounded bg-arena-base border border-arena-border font-bold text-corona shrink-0 cursor-pointer">
          <i class="fas fa-copy mr-1"></i>Copiar Link
        </button>
      </div>

      <form @submit.prevent="agregarManual" class="space-y-2.5 pt-2 border-t-2 border-arena-border">
        <div class="text-xs font-extrabold uppercase text-slate-300">Agregar jugador manualmente</div>
        <div class="grid grid-cols-2 gap-2">
          <input type="text" v-model.trim="formManual.nombre_real" placeholder="Nombre (ej. Carlos)" required class="arena-input">
          <input type="text" v-model.trim="formManual.nickname" placeholder="Nickname en CR" required class="arena-input">
        </div>
        <button type="submit" :disabled="ocupado" class="btn-arcade bg-rey border-rey-dark text-white text-xs px-4 py-2 w-full">
          <i class="fas mr-1" :class="ocupado ? 'fa-spinner fa-spin' : 'fa-plus'"></i>
          <span>Agregar al Torneo</span>
        </button>
      </form>
    </div>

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