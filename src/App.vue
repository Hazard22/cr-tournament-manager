<script setup>
import { ref, computed, onMounted } from 'vue';
import HeaderTorneo from './components/HeaderTorneo.vue';
import ListaTorneos from './components/ListaTorneos.vue';
import CrearTorneo from './components/CrearTorneo.vue';
import NavegacionTorneo from './components/NavegacionTorneo.vue';
import TablaPosiciones from './components/TablaPosiciones.vue';
import ListaJornadas from './components/ListaJornadas.vue';
import CuadroBrackets from './components/CuadroBrackets.vue';
import AdminJugadores from './components/AdminJugadores.vue';
import ModalPartido from './components/ModalPartido.vue';
import ModalPin from './components/ModalPin.vue';
import ModalRegistro from './components/ModalRegistro.vue';
import ToastAlerta from './components/ToastAlerta.vue';
import CargandoEmote from './components/CargandoEmote.vue';

const vistaActual = ref('lista');
const cargando = ref(false);
const cargandoLista = ref(false);
const guardando = ref(false);
const tab = ref('tabla');

const torneosCatalogo = ref([]);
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

async function cargarTorneosLista() {
  cargandoLista.value = true;
  try {
    const res = await fetch('/api/torneos');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Error cargando torneos');
    torneosCatalogo.value = data.torneos || [];
  } catch (err) {
    mostrarAviso(err.message, 'error');
  } finally {
    cargandoLista.value = false;
  }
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

async function seleccionarTorneo(nuevoId) {
  vistaActual.value = 'torneo';
  tab.value = 'tabla';
  await cambiarTorneo(nuevoId);
}

async function volverATorneos() {
  vistaActual.value = 'lista';
  torneoIdActual.value = null;
  const url = new URL(window.location);
  url.searchParams.delete('torneo');
  window.history.replaceState({}, '', url);
  await cargarTorneosLista();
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
  if (vistaActual.value === 'crear-torneo') vistaActual.value = 'lista';
  if (tab.value === 'jugadores') tab.value = 'tabla';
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
  const torneoParam = params.get('torneo');
  const registroParam = params.get('registro') === '1';

  if (torneoParam || registroParam) {
    if (torneoParam) torneoIdActual.value = Number(torneoParam);
    if (registroParam) modalRegistro.value = true;
    vistaActual.value = 'torneo';
    cargarDatos();
  } else {
    vistaActual.value = 'lista';
    cargarTorneosLista();
  }
});
</script>

<template>
  <ListaTorneos
    v-if="vistaActual === 'lista'"
    :torneos="torneosCatalogo"
    :cargando="cargandoLista"
    :es-admin="esAdmin"
    @seleccionar-torneo="seleccionarTorneo"
    @crear-torneo="vistaActual = 'crear-torneo'"
    @refrescar="cargarTorneosLista"
    @abrir-pin="modalPin = true"
    @cerrar-admin="cerrarAdmin"
  />

  <CrearTorneo
    v-else-if="vistaActual === 'crear-torneo' && esAdmin"
    :admin-pin="adminPin"
    @volver="volverATorneos"
    @torneo-creado="seleccionarTorneo"
    @aviso="mostrarAviso"
  />

  <div v-else class="min-h-screen flex flex-col md:flex-row">
    <NavegacionTorneo
      :tab-activa="tab"
      :es-admin="esAdmin"
      @cambiar-tab="tab = $event"
      @volver-lista="volverATorneos"
    />

    <div class="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
      <HeaderTorneo
        :torneo="torneo"
        :torneos-lista="torneosLista"
        :torneo-id-actual="torneoIdActual"
        :es-admin="esAdmin"
        :cargando="cargando"
        @cambiar-torneo="cambiarTorneo"
        @volver-lista="volverATorneos"
        @refrescar="cargarDatos"
        @abrir-registro="modalRegistro = true"
        @abrir-pin="modalPin = true"
        @cerrar-admin="cerrarAdmin"
      />

      <main class="w-full max-w-7xl mx-auto px-4 py-5 flex-1">
      <div v-if="notificacion.texto"
           class="mb-4 p-3 rounded-[7px] border-2 text-sm font-bold flex items-center justify-between"
           :class="notificacion.tipo === 'error' ? 'bg-rival/20 border-rival text-red-200' : 'bg-rey/20 border-rey text-blue-200'">
        <div class="flex items-center gap-2">
          <i class="fas" :class="notificacion.tipo === 'error' ? 'fa-exclamation-triangle text-rival' : 'fa-check-circle text-rey'"></i>
          <span>{{ notificacion.texto }}</span>
        </div>
        <button @click="notificacion.texto = ''" class="text-xs uppercase underline ml-4 cursor-pointer">Cerrar</button>
      </div>

      <CargandoEmote v-if="cargando && tab !== 'jugadores'" />

      <TablaPosiciones
        v-else-if="tab === 'tabla'"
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

      <AdminJugadores
        v-else-if="tab === 'jugadores' && esAdmin && torneo"
        :torneo="torneo"
        :admin-pin="adminPin"
        @actualizado="cargarDatos"
        @aviso="mostrarAviso"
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

  <ToastAlerta
    :notificacion="notificacion"
    @cerrar="notificacion.texto = ''"
  />

  <ModalPin
    :abierto="modalPin"
    @cerrar="modalPin = false"
    @autenticado="activarAdmin"
    @aviso="mostrarAviso"
  />
</template>