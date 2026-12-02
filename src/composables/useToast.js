import { ref } from 'vue';

export function useToast(duracionMs = 4500) {
  const notificacion = ref({ texto: '', tipo: 'ok' });
  let timerId = null;

  function limpiarAviso() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    notificacion.value.texto = '';
  }

  function mostrarAviso(texto, tipo = 'ok') {
    if (timerId) clearTimeout(timerId);
    notificacion.value = { texto, tipo };
    timerId = setTimeout(() => {
      if (notificacion.value.texto === texto) {
        notificacion.value.texto = '';
      }
      timerId = null;
    }, duracionMs);
  }

  return {
    notificacion,
    mostrarAviso,
    limpiarAviso
  };
}
