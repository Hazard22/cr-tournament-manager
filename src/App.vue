<script setup>
import { ref, onMounted } from 'vue';
import HeaderTorneo from './components/HeaderTorneo.vue';
import ListaTorneos from './components/ListaTorneos.vue';
import CrearTorneo from './components/CrearTorneo.vue';
import NavegacionTorneo from './components/NavegacionTorneo.vue';
import TablaPosiciones from './components/TablaPosiciones.vue';
import ListaJornadas from './components/ListaJornadas.vue';
import CuadroBrackets from './components/CuadroBrackets.vue';
import DashboardTorneo from './components/DashboardTorneo.vue';
import GestionarTorneo from './components/GestionarTorneo.vue';
import ModalPartido from './components/ModalPartido.vue';
import ModalPin from './components/ModalPin.vue';
import ModalRegistro from './components/ModalRegistro.vue';
import ToastAlerta from './components/ToastAlerta.vue';
import CargandoEmote from './components/CargandoEmote.vue';
import { useToast } from './composables/useToast.js';
import { useAdminAuth } from './composables/useAdminAuth.js';
import { useTorneo } from './composables/useTorneo.js';

const vistaActual = ref('lista');
const tab = ref('tabla');
const modalPin = ref(false);
const modalRegistro = ref(false);
const partidoEditando = ref(null);

const { notificacion, mostrarAviso, limpiarAviso } = useToast();
const { adminPin, esAdmin, cargarSesionAdmin, activarAdmin: guardarAdmin, cerrarAdmin: limpiarAdmin } = useAdminAuth();
const {
  cargando,
  cargandoLista,
  guardando,
  torneosCatalogo,
  torneo,
  torneosLista,
  torneoIdActual,
  tabla,
  rondas,
  partidos,
  cargarTorneosLista,
  cargarDatos,
  poblarLlaves: avanzarFaseTorneo
} = useTorneo(mostrarAviso);

async function seleccionarTorneo(nuevoId) {
  vistaActual.value = 'torneo';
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
  tab.value = torneo.value?.estado === 'FI' ? 'resumen' : 'tabla';
}

function activarAdmin(pin) {
  guardarAdmin(pin);
  mostrarAviso('Modo administrador activado');
}

function cerrarAdmin() {
  limpiarAdmin();
  if (vistaActual.value === 'crear-torneo') vistaActual.value = 'lista';
  if (tab.value === 'gestionar') tab.value = 'tabla';
}

async function poblarLlaves() {
  const ok = await avanzarFaseTorneo(adminPin.value);
  if (ok) tab.value = 'brackets';
}

onMounted(() => {
  cargarSesionAdmin();

  const params = new URLSearchParams(window.location.search);
  const torneoParam = params.get('torneo');
  const registroParam = params.get('registro') === '1';

  if (torneoParam || registroParam) {
    if (torneoParam) torneoIdActual.value = Number(torneoParam);
    if (registroParam) modalRegistro.value = true;
    vistaActual.value = 'torneo';
    cargarDatos().then(() => {
      if (torneo.value?.estado === 'FI') tab.value = 'resumen';
    });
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
      :torneo-finalizado="torneo?.estado === 'FI'"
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
        <button @click="limpiarAviso" class="text-xs uppercase underline ml-4 cursor-pointer">Cerrar</button>
      </div>

      <CargandoEmote v-if="cargando && tab !== 'gestionar'" />

      <DashboardTorneo
        v-else-if="tab === 'resumen' && torneo && torneo.estado === 'FI'"
        :torneo="torneo"
        :tabla="tabla"
        :partidos="partidos"
      />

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

      <GestionarTorneo
        v-else-if="tab === 'gestionar' && esAdmin && torneo"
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
    @cerrar="limpiarAviso"
  />

  <ModalPin
    :abierto="modalPin"
    @cerrar="modalPin = false"
    @autenticado="activarAdmin"
    @aviso="mostrarAviso"
  />
</template>