import { getPool } from '../_db.js';
import { verificarAdmin } from '../_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!verificarAdmin(req)) {
    return res.status(401).json({ error: 'No autorizado' });
  }

  const { accion } = req.body;

  try {
    const pool = getPool();

    // =========================================================================
    // ACCIÓN 1: CREAR UN NUEVO TORNEO
    // =========================================================================
    if (accion === 'crear_torneo') {
      const {
        nombre,
        formato = 'MIXTO',
        tiene_repechaje = false,
        partido_tercer_lugar = true,
        registro_abierto = true
      } = req.body;

      if (!nombre?.trim()) {
        return res.status(400).json({ error: 'El nombre del torneo es obligatorio' });
      }

      const slug = nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') + '-' + Math.floor(100 + Math.random() * 900);

      const codigoEstado = registro_abierto ? 'IN' : 'EC';
      const [[estadoRow]] = await pool.query(
        'SELECT id FROM torneos_estados WHERE estado = ?',
        [codigoEstado]
      );
      const estadoId = estadoRow?.id ?? (registro_abierto ? 1 : 2);

      const [result] = await pool.query(`
        INSERT INTO torneos (nombre, formato, tiene_repechaje, partido_tercer_lugar, registro_abierto, slug_registro, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        nombre.trim(),
        formato,
        formato === 'MIXTO' && tiene_repechaje ? 1 : 0,
        formato !== 'LIGA' && partido_tercer_lugar ? 1 : 0,
        registro_abierto ? 1 : 0,
        slug,
        estadoId
      ]);

      return res.status(200).json({
        ok: true,
        torneo_id: result.insertId,
        mensaje: 'Torneo creado correctamente'
      });
    }

    // =========================================================================
    // ACCIÓN 2: GENERAR CALENDARIO O BRACKETS AUTOMÁTICAMENTE
    // =========================================================================
    if (accion === 'generar_fixture') {
      const {
        torneo_id,
        mejor_de_liga = 3,
        mejor_de_elim = 3,
        mejor_de_rep = 1,
        modo_juego_inicial = ''
      } = req.body;

      const [[torneo]] = await pool.query('SELECT * FROM torneos WHERE id = ?', [torneo_id]);
      if (!torneo) return res.status(404).json({ error: 'Torneo no encontrado' });

      // Verificar si ya tiene partidos para evitar duplicados accidentales
      const [[{ totalPartidos }]] = await pool.query(
        'SELECT COUNT(*) AS totalPartidos FROM partidos WHERE torneo_id = ?',
        [torneo_id]
      );
      if (totalPartidos > 0) {
        return res.status(400).json({ error: 'Este torneo ya tiene partidos generados.' });
      }

      const [inscritos] = await pool.query(
        'SELECT jugador_id FROM torneo_jugadores WHERE torneo_id = ? ORDER BY id ASC',
        [torneo_id]
      );

      if (inscritos.length < 3) {
        return res.status(400).json({ error: 'Se necesitan al menos 3 jugadores inscritos' });
      }

      let rondaNum = 1;

      // 1. SI INCLUYE FASE DE LIGA (LIGA o MIXTO) -> Algoritmo Round-Robin
      if (torneo.formato === 'LIGA' || torneo.formato === 'MIXTO') {
        const lista = inscritos.map(i => i.jugador_id);
        // Mezclar orden inicial
        lista.sort(() => Math.random() - 0.5);
        if (lista.length % 2 !== 0) lista.push(null); // Descanso (Bye) si son impares

        const numRondas = lista.length - 1;
        const mitad = lista.length / 2;

        for (let r = 0; r < numRondas; r++) {
          const [rondaRes] = await pool.query(`
            INSERT INTO fases_rondas (torneo_id, tipo_fase, numero_ronda, nombre, mejor_de, modo_juego_default)
            VALUES (?, 'LIGA', ?, ?, ?, ?)
          `, [torneo_id, rondaNum, `Ronda ${rondaNum}`, mejor_de_liga, modo_juego_inicial || null]);

          const rondaId = rondaRes.insertId;

          for (let i = 0; i < mitad; i++) {
            const j1 = lista[i];
            const j2 = lista[lista.length - 1 - i];
            if (j1 !== null && j2 !== null) {
              await pool.query(`
                INSERT INTO partidos (torneo_id, ronda_id, jugador1_id, jugador2_id, mejor_de, modo_juego, estado)
                VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE')
              `, [torneo_id, rondaId, j1, j2, mejor_de_liga, modo_juego_inicial || null]);
            }
          }

          // Rotar jugadores manteniendo fijo el índice 0
          lista.splice(1, 0, lista.pop());
          rondaNum++;
        }
      }

      // 2. SI INCLUYE ELIMINATORIA (MIXTO o ELIMINATORIA)
      if (torneo.formato === 'MIXTO' || torneo.formato === 'ELIMINATORIA') {
        // Si es MIXTO con repechaje
        let rep1Id = null;
        let rep2Id = null;
        if (torneo.formato === 'MIXTO' && torneo.tiene_repechaje) {
          const [rRep] = await pool.query(`
            INSERT INTO fases_rondas (torneo_id, tipo_fase, numero_ronda, nombre, mejor_de)
            VALUES (?, 'REPECHAJE', ?, 'Repechaje', ?)
          `, [torneo_id, rondaNum++, mejor_de_rep]);

          const [pRep1] = await pool.query(`
            INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, estado)
            VALUES (?, ?, ?, 'REP_7_10', 'PENDIENTE')
          `, [torneo_id, rRep.insertId, mejor_de_rep]);
          rep1Id = pRep1.insertId;

          const [pRep2] = await pool.query(`
            INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, estado)
            VALUES (?, ?, ?, 'REP_8_9', 'PENDIENTE')
          `, [torneo_id, rRep.insertId, mejor_de_rep]);
          rep2Id = pRep2.insertId;
        }

        // Crear Rondas de Cuartos, Semis y Final
        const [rQF] = await pool.query(
          `INSERT INTO fases_rondas (torneo_id, tipo_fase, numero_ronda, nombre, mejor_de) VALUES (?, 'ELIMINATORIA', ?, 'Cuartos de Final', ?)`,
          [torneo_id, rondaNum++, mejor_de_elim]
        );
        const [rSF] = await pool.query(
          `INSERT INTO fases_rondas (torneo_id, tipo_fase, numero_ronda, nombre, mejor_de) VALUES (?, 'ELIMINATORIA', ?, 'Semifinales', ?)`,
          [torneo_id, rondaNum++, mejor_de_elim]
        );
        const [rFIN] = await pool.query(
          `INSERT INTO fases_rondas (torneo_id, tipo_fase, numero_ronda, nombre, mejor_de) VALUES (?, 'ELIMINATORIA', ?, 'Finales', ?)`,
          [torneo_id, rondaNum++, mejor_de_elim]
        );

        // Insertar Final y 3er Lugar primero para tener sus IDs
        const [pFin] = await pool.query(
          `INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, estado) VALUES (?, ?, ?, 'FIN', 'PENDIENTE')`,
          [torneo_id, rFIN.insertId, mejor_de_elim]
        );
        if (torneo.partido_tercer_lugar) {
          await pool.query(
            `INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, estado) VALUES (?, ?, ?, '3RD', 'PENDIENTE')`,
            [torneo_id, rFIN.insertId, mejor_de_elim]
          );
        }

        // Semis apuntan a la Final
        const [pSf1] = await pool.query(
          `INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, 'SF1', ?, 'PENDIENTE')`,
          [torneo_id, rSF.insertId, mejor_de_elim, pFin.insertId]
        );
        const [pSf2] = await pool.query(
          `INSERT INTO partidos (torneo_id, ronda_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, 'SF2', ?, 'PENDIENTE')`,
          [torneo_id, rSF.insertId, mejor_de_elim, pFin.insertId]
        );

        // Si es ELIMINATORIA directa de 4 jugadores, llenar Semis directo y omitir Cuartos
        if (torneo.formato === 'ELIMINATORIA' && inscritos.length <= 4) {
          await pool.query('DELETE FROM fases_rondas WHERE id = ?', [rQF.insertId]);
          const jug = [...inscritos].sort(() => Math.random() - 0.5);
          await pool.query('UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE id = ?', [jug[0]?.jugador_id || null, jug[3]?.jugador_id || null, pSf1.insertId]);
          await pool.query('UPDATE partidos SET jugador1_id = ?, jugador2_id = ? WHERE id = ?', [jug[1]?.jugador_id || null, jug[2]?.jugador_id || null, pSf2.insertId]);
        } else {
          // Cuartos apuntan a Semis
          const jug = torneo.formato === 'ELIMINATORIA'
            ? [...inscritos].sort(() => Math.random() - 0.5).map(i => i.jugador_id)
            : [];

          const [pQf1] = await pool.query(
            `INSERT INTO partidos (torneo_id, ronda_id, jugador1_id, jugador2_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, ?, ?, 'QF1', ?, 'PENDIENTE')`,
            [torneo_id, rQF.insertId, jug[0] || null, jug[7] || null, mejor_de_elim, pSf1.insertId]
          );
          const [pQf2] = await pool.query(
            `INSERT INTO partidos (torneo_id, ronda_id, jugador1_id, jugador2_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, ?, ?, 'QF2', ?, 'PENDIENTE')`,
            [torneo_id, rQF.insertId, jug[1] || null, jug[6] || null, mejor_de_elim, pSf1.insertId]
          );
          await pool.query(
            `INSERT INTO partidos (torneo_id, ronda_id, jugador1_id, jugador2_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, ?, ?, 'QF3', ?, 'PENDIENTE')`,
            [torneo_id, rQF.insertId, jug[2] || null, jug[5] || null, mejor_de_elim, pSf2.insertId]
          );
          await pool.query(
            `INSERT INTO partidos (torneo_id, ronda_id, jugador1_id, jugador2_id, mejor_de, llave_codigo, siguiente_partido_id, estado) VALUES (?, ?, ?, ?, ?, 'QF4', ?, 'PENDIENTE')`,
            [torneo_id, rQF.insertId, jug[3] || null, jug[4] || null, mejor_de_elim, pSf2.insertId]
          );

          // Enlazar repechaje hacia QF1 y QF2 si aplica
          if (rep1Id) await pool.query('UPDATE partidos SET siguiente_partido_id = ? WHERE id = ?', [pQf2.insertId, rep1Id]);
          if (rep2Id) await pool.query('UPDATE partidos SET siguiente_partido_id = ? WHERE id = ?', [pQf1.insertId, rep2Id]);
        }
      }

      // Cerrar registro y marcar torneo En curso (EC)
      const [[estadoEc]] = await pool.query(
        "SELECT id FROM torneos_estados WHERE estado = 'EC'"
      );
      await pool.query(
        'UPDATE torneos SET registro_abierto = 0, estado = ? WHERE id = ?',
        [estadoEc?.id ?? 2, torneo_id]
      );

      return res.status(200).json({ ok: true, mensaje: 'Calendario y llaves generados con éxito' });
    }

    // =========================================================================
    // ACCIÓN 3: CANCELAR TORNEO
    // =========================================================================
    if (accion === 'cancelar_torneo') {
      const { torneo_id } = req.body;
      if (!torneo_id) {
        return res.status(400).json({ error: 'ID de torneo inválido' });
      }

      const [[estadoCa]] = await pool.query(
        "SELECT id FROM torneos_estados WHERE estado = 'CA'"
      );
      const [result] = await pool.query(
        'UPDATE torneos SET registro_abierto = 0, estado = ? WHERE id = ?',
        [estadoCa?.id ?? 4, torneo_id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Torneo no encontrado' });
      }

      return res.status(200).json({
        ok: true,
        mensaje: 'Torneo cancelado correctamente'
      });
    }

    return res.status(400).json({ error: 'Acción no válida' });
  } catch (error) {
    console.error('Error en /api/torneos-admin:', error);
    return res.status(500).json({ error: error.message });
  }
}