import type { ModeloHMM, ResultadoEnumeracionHmm } from './tipos';
import { mapearIndicesObservaciones } from './validadores';

export const MAX_RUTAS_ENUMERACION_HMM = 50_000;

/**
 * Enumera exhaustivamente todas las N^T trayectorias de estados ocultos posibles
 * para verificar exactamente P(O | λ) y la ruta óptima Q* en modelos pequeños.
 */
export function enumerarSecuenciasHmm(
  modelo: ModeloHMM,
  observaciones: readonly string[],
): ResultadoEnumeracionHmm {
  const n = modelo.estados.length;
  const tTotal = observaciones.length;
  const totalRutas = n ** tTotal;

  if (!Number.isFinite(totalRutas) || totalRutas > MAX_RUTAS_ENUMERACION_HMM) {
    throw new Error(
      `La enumeración exhaustiva (${n}^${tTotal} rutas) excede el límite seguro de ${MAX_RUTAS_ENUMERACION_HMM} trayectorias.`,
    );
  }

  const indicesObs = mapearIndicesObservaciones(modelo, observaciones);
  const rutaActual = new Array<number>(tTotal);
  let probabilidadTotal = 0;
  let mejorProbabilidad = -1;
  let mejorRutaIndices: number[] = [];

  function explorar(paso: number, probAcumulada: number): void {
    if (paso === tTotal) {
      probabilidadTotal += probAcumulada;
      if (probAcumulada > mejorProbabilidad) {
        mejorProbabilidad = probAcumulada;
        mejorRutaIndices = [...rutaActual];
      }
      return;
    }

    const idxObs = indicesObs[paso]!;
    for (let i = 0; i < n; i += 1) {
      const factorTransicion =
        paso === 0 ? modelo.pi[i]! : modelo.A[rutaActual[paso - 1]!]![i]!;
      const factorEmision = modelo.B[i]![idxObs]!;
      rutaActual[paso] = i;
      explorar(paso + 1, probAcumulada * factorTransicion * factorEmision);
    }
  }

  explorar(0, 1);

  return {
    secuenciaObservaciones: [...observaciones],
    probabilidadTotal,
    mejorSecuenciaIds: mejorRutaIndices.map((idx) => modelo.estados[idx]!.id),
    mejorProbabilidad: Math.max(0, mejorProbabilidad),
    rutasEnumeradas: totalRutas,
  };
}
