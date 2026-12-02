import { ref } from 'vue';
import { listarTorneos, obtenerTorneo, avanzarFase } from '../services/torneos.js';

export function useTorneo(mostrarAviso) {
  const cargando = ref(false);
  const cargandoLista = ref(false);
  const guardando = ref(false);

  const torneosCatalogo = ref([]);
  const torneo = ref(null);
  const torneosLista = ref([]);
  const torneoIdActual = ref(null);
  const tabla = ref([]);
  const rondas = ref([]);
  const partidos = ref([]);

  async function cargarTorneosLista() {
    cargandoLista.value = true;
    try {
      const data = await listarTorneos();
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
      const data = await obtenerTorneo(torneoIdActual.value);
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

  async function poblarLlaves(adminPin) {
    guardando.value = true;
    try {
      const data = await avanzarFase(torneoIdActual.value, adminPin);
      mostrarAviso(data.mensaje);
      await cargarDatos();
      return true;
    } catch (err) {
      mostrarAviso(err.message, 'error');
      return false;
    } finally {
      guardando.value = false;
    }
  }

  return {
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
    poblarLlaves
  };
}
