<script setup>
const props = defineProps({
  tabla: { type: Array, default: () => [] },
  tieneRepechaje: { type: [Boolean, Number], default: false },
  cargando: { type: Boolean, default: false }
});

function clasePosicion(idx) {
  if (idx === 0) return 'zona-lider';
  if (idx < 6) return 'zona-directa';
  if (idx < 10 && props.tieneRepechaje) return 'zona-repechaje';
  return 'zona-eliminado';
}
</script>

<template>
  <div class="arena-panel overflow-hidden">
    <div class="arena-panel-header flex flex-wrap items-center justify-between gap-2">
      <h2 class="sc-title text-sm sm:text-base text-white">Clasificación General</h2>
      <div class="flex flex-wrap items-center gap-3 text-xs font-semibold">
        <span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm bg-corona inline-block"></i> 1° Líder</span>
        <span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm bg-rey inline-block"></i> Top 6 (Cuartos)</span>
        <span v-if="tieneRepechaje" class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm bg-slate-500 inline-block"></i> 7°–10° Repechaje</span>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-arena-alt text-slate-300 text-[11px] sm:text-xs uppercase border-b-2 border-arena-border">
            <th class="py-2.5 px-2 sm:px-3 w-9 sm:w-12 text-center">#</th>
            <th class="py-2.5 px-2 sm:px-3">Jugador</th>
            <th class="py-2.5 px-1.5 sm:px-3 text-center">PJ</th>
            <th class="py-2.5 px-1.5 sm:px-3 text-center">PG</th>
            <th class="py-2.5 px-1.5 sm:px-3 text-center">PP</th>
            <th class="py-2.5 px-3 text-center hidden sm:table-cell">SG</th>
            <th class="py-2.5 px-3 text-center hidden sm:table-cell" title="Coronas a Favor">CF</th>
            <th class="py-2.5 px-1.5 sm:px-3 text-center" title="Diferencia de Coronas">DC</th>
            <th class="py-2.5 px-2 sm:px-3 text-center text-corona">PTS</th>
          </tr>
        </thead>
        <tbody class="divide-y-2 divide-arena-border text-xs sm:text-sm tabular-nums">
          <tr v-if="!cargando && tabla.length === 0">
            <td colspan="9" class="py-8 text-center text-slate-400 text-sm">
              <i class="fas fa-users-slash text-xl mb-2 block"></i>
              Aún no hay jugadores inscritos en este torneo.
            </td>
          </tr>

          <tr v-for="(jug, idx) in tabla" :key="jug.id"
              class="hover:bg-arena-alt/70"
              :class="idx % 2 === 1 ? 'bg-arena-alt/35' : 'bg-arena-card'">
            <td class="py-2.5 px-2 sm:px-3 text-center font-extrabold" :class="clasePosicion(idx)">
              {{ idx + 1 }}
            </td>
            <td class="py-2.5 px-2 sm:px-3 min-w-0">
              <div class="font-bold text-white flex items-center gap-1.5 flex-wrap">
                <span class="truncate max-w-[120px] sm:max-w-none">{{ jug.nickname }}</span>
                <span v-if="idx === 0" class="px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase rounded bg-corona text-arena-base shrink-0">
                  <i class="fas fa-crown mr-0.5"></i> Líder
                </span>
              </div>
              <div class="text-[11px] sm:text-xs text-slate-400 truncate max-w-[140px] sm:max-w-none">{{ jug.nombre_real }}</div>
              <div class="sm:hidden text-[10px] text-slate-400 mt-0.5 font-semibold">
                SG: <span class="text-slate-200">{{ jug.SG }}</span> &bull; CF: <span class="text-slate-200">{{ jug.CF }}</span>
              </div>
            </td>
            <td class="py-2.5 px-1.5 sm:px-3 text-center font-semibold text-slate-300">{{ jug.PJ }}</td>
            <td class="py-2.5 px-1.5 sm:px-3 text-center font-bold text-emerald-400">{{ jug.PG }}</td>
            <td class="py-2.5 px-1.5 sm:px-3 text-center font-bold text-rival">{{ jug.PP }}</td>
            <td class="py-2.5 px-3 text-center font-semibold text-slate-200 hidden sm:table-cell">{{ jug.SG }}</td>
            <td class="py-2.5 px-3 text-center font-semibold text-slate-300 hidden sm:table-cell">{{ jug.CF }}</td>
            <td class="py-2.5 px-1.5 sm:px-3 text-center font-bold"
                :class="jug.DC > 0 ? 'text-emerald-400' : (jug.DC < 0 ? 'text-rival' : 'text-slate-400')">
              {{ jug.DC > 0 ? `+${jug.DC}` : jug.DC }}
            </td>
            <td class="py-2.5 px-2 sm:px-3 text-center font-extrabold text-sm sm:text-base text-corona">{{ jug.PTS }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="bg-arena-alt/60 px-4 py-2.5 border-t-2 border-arena-border text-xs text-slate-300 flex flex-wrap gap-x-6 gap-y-1">
      <span><strong>Puntos (Bo3):</strong> 2–0 = <strong>3 pts</strong> | 2–1 = <strong>2 pts</strong> | 1–2 = <strong>1 pt</strong> | 0–2 = <strong>0 pts</strong></span>
      <span><strong>Desempate:</strong> 1° PTS &rarr; 2° Sets Ganados (SG) &rarr; 3° Dif. Coronas (DC) &rarr; 4° Coronas Favor (CF)</span>
    </div>
  </div>
</template>