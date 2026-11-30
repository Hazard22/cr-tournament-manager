<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue';
import CargandoEmote from './CargandoEmote.vue';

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

const jugadores = ref([]);
const cargando = ref(false);
const guardando = ref(false);
const cargandoInscripcion = ref(false);
const busqueda = ref('');

const formManual = reactive({
  nombre_real: '',
  nickname: ''
});

const enlacePublico = computed(() => `${window.location.origin}/?torneo=${props.torneo.id}&registro=1`);

const jugadorSeleccionado = ref(null);
const form = ref({
  id: null,
  nombre_real: '',
  nickname: '',
  player_tag: ''
});

const jugadoresFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase();
  if (!q) return jugadores.value;
  return jugadores.value.filter(j =>
    (j.nickname || '').toLowerCase().includes(q) ||
    (j.nombre_real || '').toLowerCase().includes(q) ||
    (j.player_tag || '').toLowerCase().includes(q)
  );
});

async function cargarJugadores() {
  if (!props.torneo?.id || !props.adminPin) return;
  cargando.value = true;
  try {
    const res = await fetch(`/api/jugadores-admin?torneo_id=${props.torneo.id}`, {
      headers: { 'x-admin-pin': props.adminPin }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error cargando jugadores');
    jugadores.value = data.jugadores || [];
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargando.value = false;
  }
}

function abrirDetalle(jugador) {
  jugadorSeleccionado.value = jugador;
  form.value = {
    id: jugador.id,
    nombre_real: jugador.nombre_real || '',
    nickname: jugador.nickname || '',
    player_tag: jugador.player_tag || ''
  };
}

function cerrarDetalle() {
  jugadorSeleccionado.value = null;
}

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
    const res = await fetch('/api/jugadores-admin', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': props.adminPin
      },
      body: JSON.stringify({
        id: form.value.id,
        nombre_real: form.value.nombre_real.trim(),
        nickname: form.value.nickname.trim(),
        player_tag: form.value.player_tag.trim()
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error guardando cambios');

    emit('aviso', data.mensaje || 'Jugador actualizado');
    cerrarDetalle();
    await cargarJugadores();
    emit('actualizado');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    guardando.value = false;
  }
}

function formatearFecha(fechaIso) {
  if (!fechaIso) return '—';
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(new Date(fechaIso));
  } catch {
    return '—';
  }
}

function copiarEnlace() {
  navigator.clipboard.writeText(enlacePublico.value);
  emit('aviso', 'Enlace de inscripción copiado al portapapeles');
}

async function toggleRegistro() {
  cargandoInscripcion.value = true;
  try {
    const res = await fetch('/api/inscripcion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': props.adminPin
      },
      body: JSON.stringify({
        accion: 'toggle_registro',
        torneo_id: props.torneo.id,
        registro_abierto: !props.torneo.registro_abierto
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error cambiando estado de registro');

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
    const res = await fetch('/api/inscripcion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': props.adminPin
      },
      body: JSON.stringify({
        torneo_id: props.torneo.id,
        nombre_real: formManual.nombre_real.trim(),
        nickname: formManual.nickname.trim()
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error inscribiendo jugador');

    formManual.nombre_real = '';
    formManual.nickname = '';
    emit('aviso', data.mensaje || 'Jugador inscrito');
    await cargarJugadores();
    emit('actualizado');
  } catch (err) {
    emit('aviso', err.message, 'error');
  } finally {
    cargandoInscripcion.value = false;
  }
}

watch(() => props.torneo?.id, cargarJugadores);
onMounted(cargarJugadores);
</script>

<template>
  <div class="space-y-4">
    <!-- Control de Inscripciones -->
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

    <!-- Encabezado y Buscador -->
    <div class="arena-panel overflow-hidden">
      <div class="arena-panel-header flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="sc-title text-sm sm:text-base text-white flex items-center gap-2">
            <i class="fas fa-users-cog text-corona"></i>
            <span>Jugadores del Torneo</span>
          </h2>
          <p class="text-xs text-slate-400 mt-0.5">
            Administra los datos de los {{ jugadores.length }} participantes inscritos en <strong class="text-slate-200">{{ torneo.nombre }}</strong>
          </p>
        </div>

        <div class="flex items-center gap-2 w-full sm:w-auto">
          <div class="relative flex-1 sm:w-64">
            <i class="fas fa-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input
              v-model="busqueda"
              type="text"
              placeholder="Buscar nick, nombre o #tag..."
              class="arena-input w-full pl-8 pr-8 py-2 sm:py-1.5 text-xs"
            >
            <button
              v-if="busqueda"
              type="button"
              @click="busqueda = ''"
              title="Limpiar búsqueda"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 cursor-pointer"
            >
              <i class="fas fa-times text-xs"></i>
            </button>
          </div>
          <button
            type="button"
            @click="cargarJugadores"
            :disabled="cargando"
            title="Recargar lista"
            class="px-3 py-2 sm:py-1.5 rounded-[6px] bg-arena-base border-2 border-arena-border text-slate-300 hover:text-white text-xs cursor-pointer shrink-0"
          >
            <i class="fas fa-sync-alt" :class="{ 'fa-spin text-corona': cargando }"></i>
          </button>
        </div>
      </div>

      <!-- Lista / Tabla de Jugadores -->
      <CargandoEmote v-if="cargando" />

      <template v-else>
        <!-- Vista Móvil (Tarjetas sin scroll horizontal) -->
        <div class="md:hidden divide-y divide-arena-border/60">
          <div v-if="jugadoresFiltrados.length === 0" class="py-8 px-4 text-center text-slate-400 text-xs font-semibold">
            No se encontraron jugadores{{ busqueda ? ` para "${busqueda}"` : ' inscritos en este torneo' }}.
          </div>

          <div
            v-for="(j, idx) in jugadoresFiltrados"
            :key="`mob-${j.id}`"
            @click="abrirDetalle(j)"
            class="p-3.5 hover:bg-arena-alt/45 active:bg-arena-alt/70 transition-colors space-y-2 cursor-pointer"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xs font-bold text-slate-400 tabular-nums shrink-0">#{{ idx + 1 }}</span>
                <span class="font-extrabold text-white text-sm truncate">{{ j.nickname }}</span>
              </div>
              <button
                type="button"
                @click.stop="abrirDetalle(j)"
                class="btn-arcade bg-rey border-rey-dark text-white text-[11px] px-3 py-1.5 inline-flex items-center gap-1.5 shrink-0"
              >
                <i class="fas fa-user-edit"></i>
                <span>Detalles</span>
              </button>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap items-center gap-2 min-w-0">
                <span class="text-slate-300 font-medium truncate">{{ j.nombre_real }}</span>
                <span
                  v-if="j.player_tag"
                  class="inline-flex items-center px-2 py-0.5 rounded bg-arena-base border border-arena-border font-mono text-[11px] font-bold text-sky-300"
                >
                  {{ j.player_tag }}
                </span>
                <span v-else class="text-[11px] italic text-slate-500">Sin tag</span>
              </div>

              <div class="tabular-nums text-[11px] font-bold text-slate-300 shrink-0 bg-arena-base px-2 py-0.5 rounded border border-arena-border">
                <span class="text-corona">{{ j.victorias || 0 }}G</span>
                <span class="text-slate-500"> / </span>
                <span>{{ j.partidos_jugados || 0 }}J</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Vista Escritorio (Tabla) -->
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-arena-base/70 border-b-2 border-arena-border text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                <th class="py-3 px-4">#</th>
                <th class="py-3 px-4">Nickname</th>
                <th class="py-3 px-4">Nombre Real</th>
                <th class="py-3 px-4">Player Tag</th>
                <th class="py-3 px-4 text-center">Duelos (G/J)</th>
                <th class="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-arena-border/60 text-sm">
              <tr v-if="jugadoresFiltrados.length === 0">
                <td colspan="6" class="py-8 text-center text-slate-400 text-xs font-semibold">
                  No se encontraron jugadores{{ busqueda ? ` para "${busqueda}"` : ' inscritos en este torneo' }}.
                </td>
              </tr>

              <tr
                v-for="(j, idx) in jugadoresFiltrados"
                :key="j.id"
                class="hover:bg-arena-alt/45 transition-colors"
              >
                <td class="py-3 px-4 text-xs font-bold text-slate-400 tabular-nums">
                  {{ idx + 1 }}
                </td>
                <td class="py-3 px-4">
                  <span class="font-extrabold text-white">{{ j.nickname }}</span>
                </td>
                <td class="py-3 px-4 text-slate-300 font-medium">
                  {{ j.nombre_real }}
                </td>
                <td class="py-3 px-4">
                  <span
                    v-if="j.player_tag"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-arena-base border border-arena-border font-mono text-xs font-bold text-sky-300"
                  >
                    {{ j.player_tag }}
                  </span>
                  <span v-else class="text-xs italic text-slate-500">Sin tag</span>
                </td>
                <td class="py-3 px-4 text-center tabular-nums text-xs font-bold text-slate-300">
                  <span class="text-corona">{{ j.victorias || 0 }}</span>
                  <span class="text-slate-500"> / </span>
                  <span>{{ j.partidos_jugados || 0 }}</span>
                </td>
                <td class="py-3 px-4 text-right">
                  <button
                    type="button"
                    @click="abrirDetalle(j)"
                    class="btn-arcade bg-rey border-rey-dark text-white text-[11px] px-3 py-1.5 inline-flex items-center gap-1.5"
                  >
                    <i class="fas fa-user-edit"></i>
                    <span>Detalles</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <!-- Modal Detalles / Edición de Jugador -->
    <div
      v-if="jugadorSeleccionado"
      class="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto"
      @click.self="cerrarDetalle"
    >
      <form @submit.prevent="guardarCambios" class="arena-panel max-w-md w-full overflow-hidden my-auto">
        <div class="arena-panel-header flex items-center justify-between">
          <div class="flex items-center gap-2">
            <i class="fas fa-id-card text-corona"></i>
            <h3 class="sc-title text-sm text-white">Detalles del Jugador</h3>
          </div>
          <button
            type="button"
            @click="cerrarDetalle"
            class="text-slate-400 hover:text-white font-bold text-sm p-1 cursor-pointer"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="p-4 space-y-4">
          <!-- Resumen rápido -->
          <div class="grid grid-cols-3 gap-2 p-2.5 rounded-[7px] bg-arena-base border border-arena-border text-center">
            <div>
              <div class="text-[10px] font-bold uppercase text-slate-400">ID</div>
              <div class="text-xs font-extrabold text-slate-200 tabular-nums">#{{ jugadorSeleccionado.id }}</div>
            </div>
            <div>
              <div class="text-[10px] font-bold uppercase text-slate-400">Duelos</div>
              <div class="text-xs font-extrabold text-corona tabular-nums">
                {{ jugadorSeleccionado.victorias || 0 }}G / {{ jugadorSeleccionado.partidos_jugados || 0 }}J
              </div>
            </div>
            <div>
              <div class="text-[10px] font-bold uppercase text-slate-400">Inscrito</div>
              <div class="text-xs font-bold text-slate-200">{{ formatearFecha(jugadorSeleccionado.registrado_en) }}</div>
            </div>
          </div>

          <!-- Campos editables -->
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
              @click="cerrarDetalle"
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
        </div>
      </form>
    </div>
  </div>
</template>
