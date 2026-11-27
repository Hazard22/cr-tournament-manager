<script setup>
import { ref, computed, onMounted } from 'vue';
import HeaderTorneo from './components/HeaderTorneo.vue';
import NavegacionTorneo from './components/NavegacionTorneo.vue';
import TablaPosiciones from './components/TablaPosiciones.vue';
import ListaJornadas from './components/ListaJornadas.vue';
import CuadroBrackets from './components/CuadroBrackets.vue';
import PanelAdmin from './components/PanelAdmin.vue';
import ModalPartido from './components/ModalPartido.vue';
import ModalPin from './components/ModalPin.vue';
import ModalRegistro from './components/ModalRegistro.vue';
import ToastAlerta from './components/ToastAlerta.vue';

const cargando = ref(true);
const guardando = ref(false);
const tab = ref('tabla');

const torneo = ref(null);
const torneosLista = ref([]);
const torneoIdActual = ref(null);
const tabla = ref([]);
const rondas = ref([]);
const partidos = ref([]);

const adminPin = ref('');
const esAdmin = computed(() => Boolean(adminPin.value));

const modalPin = ref(false);
const modalRegistro = ref(false);
const partidoEditando = ref(null);

const notificacion = ref({ texto: '', tipo: 'ok' });

function mostrarAviso(texto, tipo = 'ok') {
  notificacion.value = { texto, tipo };
  setTimeout(() => {
    if (notificacion.value.texto === texto) notificacion.value.texto = '';
  }, 4500);
}

async function cargarDatos() {
  cargando.value = true;
  try {
    const url = torneoIdActual.value ? `/api/torneo?id=${torneoIdActual.value}` : '/api/torneo';
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error cargando datos');

    torneosLista.value = data.torneosLista || [];
    torneo.value = data.torneo;
    torneoIdActual.value = Number(data.torneo.id);
    tabla.value = data.tabla;
    rondas.value = data.rondas;
    partidos.value = data.partidos;
  } catch (err) {
    mostrarAviso(err.message, 'error');
  } finally {
    cargando.value = false;
  }
}

async function cambiarTorneo(nuevoId) {
  torneoIdActual.value = nuevoId;
  const url = new URL(window.location);
  url.searchParams.set('torneo', nuevoId);
  window.history.replaceState({}, '', url);
  await cargarDatos();
}

function activarAdmin(pin) {
  adminPin.value = pin;
  sessionStorage.setItem('cr_admin_pin', pin);
  mostrarAviso('Modo administrador activado');
}

function cerrarAdmin() {
  adminPin.value = '';
  sessionStorage.removeItem('cr_admin_pin');
  if (tab.value === 'admin') tab.value = 'tabla';
}

async function poblarLlaves() {
  guardando.value = true;
  try {
    const res = await fetch('/api/avanzar-fase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': adminPin.value },
      body: JSON.stringify({ torneo_id: torneoIdActual.value })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error generando llaves');

    mostrarAviso(data.mensaje);
    await cargarDatos();
    tab.value = 'brackets';
  } catch (err) {
    mostrarAviso(err.message, 'error');
  } finally {
    guardando.value = false;
  }
}

onMounted(() => {
  const pinGuardado = sessionStorage.getItem('cr_admin_pin');
  if (pinGuardado) adminPin.value = pinGuardado;

  const params = new URLSearchParams(window.location.search);
  if (params.get('torneo')) torneoIdActual.value = Number(params.get('torneo'));
  if (params.get('registro') === '1') modalRegistro.value = true;

  cargarDatos();
});
</script>

<template>
  <div class="min-h-screen flex flex-col md:flex-row">
    <NavegacionTorneo
      :tab-activa="tab"
      :es-admin="esAdmin"
      @cambiar-tab="tab = $event"
    />

    <div class="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
      <HeaderTorneo
        :torneo="torneo"
        :torneos-lista="torneosLista"
        :torneo-id-actual="torneoIdActual"
        :es-admin="esAdmin"
        :cargando="cargando"
        @cambiar-torneo="cambiarTorneo"
        @refrescar="cargarDatos"
        @abrir-registro="modalRegistro = true"
        @abrir-pin="modalPin = true"
        @cerrar-admin="cerrarAdmin"
      />

      <ToastAlerta
        :notificacion="notificacion"
        @cerrar="notificacion.texto = ''"
      />

      <main class="w-full max-w-7xl mx-auto px-4 py-5 flex-1">
      <Transition name="fade-slide">
        <div v-if="cargando" class="arena-panel border-rey p-4 mb-4 flex items-center gap-3">
          <i class="fas fa-spinner fa-spin text-rey text-lg"></i>
          <span class="text-sm font-bold text-blue-200">Sincronizando datos de la arena con Layerbase...</span>
        </div>
      </Transition>

      <div v-if="notificacion.texto"
           class="mb-4 p-3 rounded-[7px] border-2 text-sm font-bold flex items-center justify-between"
           :class="notificacion.tipo === 'error' ? 'bg-rival/20 border-rival text-red-200' : 'bg-rey/20 border-rey text-blue-200'">
        <div class="flex items-center gap-2">
          <i class="fas" :class="notificacion.tipo === 'error' ? 'fa-exclamation-triangle text-rival' : 'fa-check-circle text-rey'"></i>
          <span>{{ notificacion.texto }}</span>
        </div>
        <button @click="notificacion.texto = ''" class="text-xs uppercase underline ml-4 cursor-pointer">Cerrar</button>
      </div>

      <TablaPosiciones
        v-if="tab === 'tabla'"
        :tabla="tabla"
        :tiene-repechaje="torneo?.tiene_repechaje"
        :cargando="cargando"
      />

      <ListaJornadas
        v-else-if="tab === 'jornadas'"
        :rondas="rondas"
        :partidos="partidos"
        :es-admin="esAdmin"
        :cargando="cargando"
        @editar-partido="partidoEditando = $event"
      />

      <CuadroBrackets
        v-else-if="tab === 'brackets'"
        :partidos="partidos"
        :es-admin="esAdmin"
        :guardando="guardando"
        @editar-partido="partidoEditando = $event"
        @poblar-llaves="poblarLlaves"
      />

      <PanelAdmin
        v-else-if="tab === 'admin' && esAdmin && torneo"
        :torneo="torneo"
        :total-inscritos="tabla.length"
        :total-partidos="partidos.length"
        :admin-pin="adminPin"
        :guardando="guardando"
        @recargar="cargarDatos"
        @torneo-creado="cambiarTorneo"
        @poblar-llaves="poblarLlaves"
        @aviso="mostrarAviso"
        @cambiar-tab="tab = $event"
      />
    </main>
    </div>

    <!-- Modales -->
    <ModalPartido
      :partido="partidoEditando"
      :admin-pin="adminPin"
      @cerrar="partidoEditando = null"
      @guardado="cargarDatos"
      @aviso="mostrarAviso"
    />

    <ModalPin
      :abierto="modalPin"
      @cerrar="modalPin = false"
      @autenticado="activarAdmin"
      @aviso="mostrarAviso"
    />

    <ModalRegistro
      v-if="torneo"
      :abierto="modalRegistro"
      :torneo-id="Number(torneo.id)"
      :registro-abierto="torneo.registro_abierto"
      @cerrar="modalRegistro = false"
      @inscrito="cargarDatos"
      @aviso="mostrarAviso"
    />
  </div>
</template>