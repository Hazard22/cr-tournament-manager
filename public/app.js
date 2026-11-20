function torneoApp() {
  return {
    cargando: true,
    guardando: false, // Bloquea botones y muestra spinner en operaciones POST
    tab: 'tabla',
    torneo: null,
    tabla: [],
    rondas: [],
    partidos: [],
    rondaSeleccionada: 'TODAS',
    torneoIdActual: null,
    torneosLista: [],

    columnasBracket: [
      {
        titulo: 'Repechaje (1 Set)',
        colorClase: 'text-slate-300',
        espaciado: 'space-y-6',
        llaves: [
          { code: 'REP_8_9', label: '8° vs 9° (Define 8vo)', ph1: '8° Lugar', ph2: '9° Lugar' },
          { code: 'REP_7_10', label: '7° vs 10° (Define 7mo)', ph1: '7° Lugar', ph2: '10° Lugar' }
        ]
      },
      {
        titulo: 'Cuartos de Final',
        colorClase: 'text-rey',
        espaciado: 'space-y-4',
        llaves: [
          { code: 'QF1', label: '1° vs 8°', ph1: '1° Lugar', ph2: 'Ganador Rep.' },
          { code: 'QF2', label: '2° vs 7°', ph1: '2° Lugar', ph2: 'Ganador Rep.' },
          { code: 'QF3', label: '3° vs 6°', ph1: '3° Lugar', ph2: '6° Lugar' },
          { code: 'QF4', label: '4° vs 5°', ph1: '4° Lugar', ph2: '5° Lugar' }
        ]
      },
      {
        titulo: 'Semifinales',
        colorClase: 'text-rey',
        espaciado: 'space-y-16',
        llaves: [
          { code: 'SF1', label: 'Semifinal 1', ph1: 'Ganador QF1', ph2: 'Ganador QF2' },
          { code: 'SF2', label: 'Semifinal 2', ph1: 'Ganador QF3', ph2: 'Ganador QF4' }
        ]
      },
      {
        titulo: 'Podio Final',
        colorClase: 'text-corona border-corona',
        espaciado: 'space-y-10',
        llaves: [
          { code: 'FIN', label: 'Gran Final', ph1: 'Ganador SF1', ph2: 'Ganador SF2', destacada: true },
          { code: '3RD', label: 'Partido 3er Lugar', ph1: 'Perdedor SF1', ph2: 'Perdedor SF2' }
        ]
      }
    ],

    formNuevoTorneo: {
      nombre: '',
      formato: 'MIXTO',
      tiene_repechaje: false,
      partido_tercer_lugar: true,
      registro_abierto: true
    },
    formFixture: {
      mejor_de: 3,
      modo_juego_inicial: ''
    },

    // Estado Admin
    esAdmin: false,
    adminPin: '',
    pinInput: '',
    modalPin: false,

    // Modales y formularios
    modalPartido: false,
    partidoEdit: null,
    formPartido: { set1: null, set2: null, set3: null, modo_juego: '' },

    modalRegistro: false,
    formRegistro: { nombre_real: '', nickname: '' },

    notificacion: { texto: '', tipo: 'ok' },

    async init() {
      const pinGuardado = sessionStorage.getItem('cr_admin_pin');
      if (pinGuardado) {
        this.adminPin = pinGuardado;
        this.esAdmin = true;
      }

      const params = new URLSearchParams(window.location.search);
      if (params.get('torneo')) {
        this.torneoIdActual = Number(params.get('torneo'));
      }
      if (params.get('registro') === '1') {
        this.modalRegistro = true;
      }

      await this.cargarDatos();
    },

    mostrarAviso(texto, tipo = 'ok') {
      this.notificacion = { texto, tipo };
      setTimeout(() => {
        if (this.notificacion.texto === texto) this.notificacion.texto = '';
      }, 4500);
    },

    async cargarDatos() {
      this.cargando = true;
      try {
        const url = this.torneoIdActual
          ? `/api/torneo?id=${this.torneoIdActual}`
          : '/api/torneo';

        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error cargando datos');

        this.torneosLista = data.torneosLista || [];
        this.torneo = data.torneo;
        this.tabla = data.tabla;
        this.rondas = data.rondas;
        this.partidos = data.partidos;

        // Sincronizar el <select> después de que Alpine pinte las <option>
        this.$nextTick(() => {
          this.torneoIdActual = Number(data.torneo.id);
        });

        if (this.rondaSeleccionada === 'TODAS') {
          const rondaActiva = this.rondas.find(r =>
            this.partidos.some(p => p.ronda_id === r.id && p.estado === 'PENDIENTE' && p.jugador1_id)
          );
          if (rondaActiva) this.rondaSeleccionada = rondaActiva.id;
        }
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.cargando = false;
      }
    },

    // --- Helpers de presentación ---
    clasePosicion(idx) {
      if (idx === 0) return 'zona-lider';
      if (idx < 6) return 'zona-directa';
      if (idx < 10 && this.torneo?.tiene_repechaje) return 'zona-repechaje';
      return 'zona-eliminado';
    },

    enlaceRegistroPublico() {
      return `${window.location.origin}/?torneo=${this.torneoIdActual}&registro=1`;
    },

    rondasFiltradas() {
      return this.rondaSeleccionada === 'TODAS'
        ? this.rondas
        : this.rondas.filter(r => r.id === this.rondaSeleccionada);
    },

    partidosPorRonda(rondaId) {
      return this.partidos.filter(p => p.ronda_id === rondaId);
    },

    resumenRonda(rondaId) {
      const lista = this.partidosPorRonda(rondaId);
      const jugados = lista.filter(p => p.estado === 'JUGADO').length;
      return `(${jugados}/${lista.length})`;
    },

    partidoPorCodigo(codigo) {
      return this.partidos.find(p => p.llave_codigo === codigo) || null;
    },

    setsJugador(partido, jugadorId) {
      if (!partido || !jugadorId) return 0;
      return [partido.set1_ganador_id, partido.set2_ganador_id, partido.set3_ganador_id]
        .filter(id => id === jugadorId).length;
    },

    marcadorTexto(partido) {
      return `${this.setsJugador(partido, partido.jugador1_id)} - ${this.setsJugador(partido, partido.jugador2_id)}`;
    },

    formatearFecha(fechaIso) {
      if (!fechaIso) return '';
      return new Date(fechaIso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', timeZone: 'UTC' });
    },

    // --- Navegación y Creación de Torneos ---
    async cambiarTorneo() {
      this.rondaSeleccionada = 'TODAS';
      const url = new URL(window.location);
      url.searchParams.set('torneo', this.torneoIdActual);
      window.history.replaceState({}, '', url);
      await this.cargarDatos();
    },

    async crearNuevoTorneo() {
      this.guardando = true;
      try {
        const res = await fetch('/api/torneos-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': this.adminPin },
          body: JSON.stringify({ accion: 'crear_torneo', ...this.formNuevoTorneo })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error creando torneo');

        this.formNuevoTorneo.nombre = '';
        this.torneoIdActual = Number(data.torneo_id);
        this.rondaSeleccionada = 'TODAS';
        this.mostrarAviso(data.mensaje);
        await this.cargarDatos();
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    async generarFixture() {
      this.guardando = true;
      try {
        const res = await fetch('/api/torneos-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': this.adminPin },
          body: JSON.stringify({
            accion: 'generar_fixture',
            torneo_id: this.torneoIdActual,
            mejor_de_liga: this.formFixture.mejor_de,
            mejor_de_elim: this.formFixture.mejor_de,
            mejor_de_rep: 1,
            modo_juego_inicial: this.formFixture.modo_juego_inicial
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error generando calendario');

        this.mostrarAviso(data.mensaje);
        await this.cargarDatos();
        this.tab = 'jornadas';
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    // --- Admin Auth ---
    async loginAdmin() {
      this.guardando = true;
      try {
        const res = await fetch('/api/admin-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: this.pinInput })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) return this.mostrarAviso('PIN incorrecto', 'error');

        this.adminPin = this.pinInput;
        this.esAdmin = true;
        sessionStorage.setItem('cr_admin_pin', this.pinInput);
        this.pinInput = '';
        this.modalPin = false;
        this.mostrarAviso('Modo administrador activado');
      } catch {
        this.mostrarAviso('Error validando PIN', 'error');
      } finally {
        this.guardando = false;
      }
    },

    cerrarAdmin() {
      this.esAdmin = false;
      this.adminPin = '';
      sessionStorage.removeItem('cr_admin_pin');
      if (this.tab === 'admin') this.tab = 'tabla';
    },

    // --- Edición de Partidos ---
    abrirModalPartido(partido) {
      this.partidoEdit = partido;
      this.formPartido = {
        set1: partido.set1_ganador_id || null,
        set2: partido.set2_ganador_id || null,
        set3: partido.set3_ganador_id || null,
        modo_juego: partido.modo_juego || ''
      };
      this.modalPartido = true;
    },

    seleccionarSet(numSet, jugadorId) {
      const key = 'set' + numSet;
      this.formPartido[key] = this.formPartido[key] === jugadorId ? null : jugadorId;
      if (this.partidoEdit.mejor_de === 3 && this.formPartido.set1 && this.formPartido.set1 === this.formPartido.set2) {
        this.formPartido.set3 = null;
      }
    },

    async guardarPartido(limpiar = false) {
      this.guardando = true;
      try {
        const res = await fetch('/api/partido', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': this.adminPin },
          body: JSON.stringify({
            partido_id: this.partidoEdit.id,
            set1_ganador_id: this.formPartido.set1,
            set2_ganador_id: this.formPartido.set2,
            set3_ganador_id: this.formPartido.set3,
            modo_juego: this.formPartido.modo_juego,
            limpiar
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error guardando partido');

        this.modalPartido = false;
        this.mostrarAviso(limpiar ? 'Partido reiniciado a pendiente' : 'Resultado guardado correctamente');
        await this.cargarDatos();
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    // --- Inscripciones y Fases ---
    async registrarJugador(desdeAdmin = false) {
      this.guardando = true;
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (desdeAdmin) headers['x-admin-pin'] = this.adminPin;

        const res = await fetch('/api/inscripcion', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            torneo_id: this.torneoIdActual,
            nombre_real: this.formRegistro.nombre_real,
            nickname: this.formRegistro.nickname
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo completar el registro');

        this.formRegistro = { nombre_real: '', nickname: '' };
        this.modalRegistro = false;
        this.mostrarAviso(data.mensaje || 'Jugador inscrito');
        await this.cargarDatos();
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    async toggleRegistro() {
      this.guardando = true;
      try {
        const res = await fetch('/api/inscripcion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': this.adminPin },
          body: JSON.stringify({
            accion: 'toggle_registro',
            torneo_id: this.torneoIdActual,
            registro_abierto: !this.torneo.registro_abierto
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error cambiando estado de registro');

        this.torneo.registro_abierto = data.registro_abierto ? 1 : 0;
        this.mostrarAviso(data.registro_abierto ? 'Inscripciones abiertas' : 'Inscripciones cerradas');
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    async poblarLlaves() {
      this.guardando = true;
      try {
        const res = await fetch('/api/avanzar-fase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-pin': this.adminPin },
          body: JSON.stringify({ torneo_id: this.torneoIdActual })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error generando llaves');

        this.mostrarAviso(data.mensaje);
        await this.cargarDatos();
        this.tab = 'brackets';
      } catch (err) {
        this.mostrarAviso(err.message, 'error');
      } finally {
        this.guardando = false;
      }
    },

    copiarEnlace() {
      navigator.clipboard.writeText(this.enlaceRegistroPublico());
      this.mostrarAviso('Enlace de inscripción copiado al portapapeles');
    }
  };
}