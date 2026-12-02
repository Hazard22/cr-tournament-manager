import { ref, computed } from 'vue';

const STORAGE_KEY = 'cr_admin_pin';

export function useAdminAuth() {
  const adminPin = ref('');
  const esAdmin = computed(() => Boolean(adminPin.value));

  function cargarSesionAdmin() {
    const pinGuardado = sessionStorage.getItem(STORAGE_KEY);
    if (pinGuardado) {
      adminPin.value = pinGuardado;
    }
  }

  function activarAdmin(pin) {
    adminPin.value = pin;
    sessionStorage.setItem(STORAGE_KEY, pin);
  }

  function cerrarAdmin() {
    adminPin.value = '';
    sessionStorage.removeItem(STORAGE_KEY);
  }

  return {
    adminPin,
    esAdmin,
    cargarSesionAdmin,
    activarAdmin,
    cerrarAdmin
  };
}
