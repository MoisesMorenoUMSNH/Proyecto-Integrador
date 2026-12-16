import { formatearNumeroAcademico } from '../factor/operaciones';
import type {
  CeldaForward,
  ModeloHMM,
  PasoTiempoForward,
  TrazaForwardHmm,
} from './tipos';
import { mapearIndicesObservaciones } from './validadores';

/**
 * Ejecuta el algoritmo Forward (α_t(i)) en notación de Rabiner (t = 1..T).
 * Calcula valores directos para verificación manual y valores escalados con c_t
 * para mantener exactitud en log-verosimilitud sin underflow numérico.
 */
export function ejecutarForward(
  modelo: ModeloHMM,
  observaciones: readonly string[],
): TrazaForwardHmm {
  // N = número de estados ocultos; indicesObs convierte cada símbolo O_t a su columna en B
  const n = modelo.estados.length;
  const indicesObs = mapearIndicesObservaciones(modelo, observaciones);
  const pasos: PasoTiempoForward[] = [];

  // Guardamos el vector α del paso anterior en dos versiones:
  // - alphaDirectoPrevio: valores crudos α_{t-1}(i) para cotejar cálculos a mano
  // - alphaEscPrevio: valores normalizados α̂_{t-1}(i) que evitan underflow en secuencias largas
  let alphaDirectoPrevio: number[] = [];
  let alphaEscPrevio: number[] = [];
  let esSecuenciaImposible = false;
  let logProbabilidad = 0;

  // Recorrido temporal t = 1, 2, ..., T (idxT = 0 .. T-1)
  for (let idxT = 0; idxT < indicesObs.length; idxT += 1) {
    const t = idxT + 1;
    const idxObs = indicesObs[idxT]!;
    const idObs = observaciones[idxT]!;
    const esInicializacion = idxT === 0;

    // Arreglos para el instante actual t (un valor por cada estado destino j = 0 .. N-1)
    const valoresDirectos = new Array<number>(n).fill(0);
    const valoresSinEscalar = new Array<number>(n).fill(0);
    const sumasTransicion: (number | null)[] = new Array<number | null>(n).fill(null);

    for (let j = 0; j < n; j += 1) {
      // Probabilidad de emisión b_j(O_t): qué tan probable es observar O_t estando en el estado j
      const bjo = modelo.B[j]![idxObs]!;
      if (esInicializacion) {
        // PASO 1 — Inicialización (t = 1): α_1(j) = π_j · b_j(O_1)
        const piJ = modelo.pi[j]!;
        valoresDirectos[j] = piJ * bjo;
        valoresSinEscalar[j] = piJ * bjo;
      } else {
        // PASO 2 — Inducción (t >= 2):
        // Sumamos sobre todos los estados previos i: ∑_{i=1}^N α_{t-1}(i) · a_{ij}
        let sumaDir = 0;
        let sumaEsc = 0;
        for (let i = 0; i < n; i += 1) {
          const aij = modelo.A[i]![j]!;
          sumaDir += alphaDirectoPrevio[i]! * aij;
          sumaEsc += alphaEscPrevio[i]! * aij;
        }
        sumasTransicion[j] = sumaDir;
        // Multiplicamos la suma de transiciones entrantes por la emisión b_j(O_t)
        valoresDirectos[j] = sumaDir * bjo;
        valoresSinEscalar[j] = sumaEsc * bjo;
      }
    }

    // Suma total de α_t(j) en este instante (en t = T coincide con P(O | λ))
    const sumaDirecta = valoresDirectos.reduce((acc, v) => acc + v, 0);
    const sumaParaEscalar = valoresSinEscalar.reduce((acc, v) => acc + v, 0);

    // ESCALAMIENTO (Rabiner): c_t = 1 / ∑_j α̃_t(j) para que ∑_j α̂_t(j) = 1 en cada t
    let factorEscala = 0;
    const valoresEscalados = new Array<number>(n).fill(0);
    if (sumaParaEscalar > 0) {
      factorEscala = 1 / sumaParaEscalar;
      // Propiedad exacta: ln P(O | λ) = -∑_{t=1}^T ln(c_t)
      logProbabilidad -= Math.log(factorEscala);
      for (let j = 0; j < n; j += 1) {
        valoresEscalados[j] = valoresSinEscalar[j]! * factorEscala;
      }
    } else {
      // Ninguna trayectoria puede generar O_1..O_t: P(O | λ) = 0 y ln P = -∞
      esSecuenciaImposible = true;
      logProbabilidad = -Infinity;
    }

    // Construimos la traza explicativa de cada celda para mostrarla en las tablas de la UI
    const celdas: CeldaForward[] = [];
    for (let j = 0; j < n; j += 1) {
      const estado = modelo.estados[j]!;
      const bjo = modelo.B[j]![idxObs]!;
      const valDir = valoresDirectos[j]!;
      const textoCalculo = esInicializacion
        ? `${formatearNumeroAcademico(modelo.pi[j]!)} × ${formatearNumeroAcademico(bjo)} = ${formatearNumeroAcademico(valDir)}`
        : `[${alphaDirectoPrevio
            .map((aPrev, i) => `${formatearNumeroAcademico(aPrev)}×${formatearNumeroAcademico(modelo.A[i]![j]!)}`)
            .join(' + ')}] × ${formatearNumeroAcademico(bjo)} = ${formatearNumeroAcademico(valDir)}`;

      celdas.push({
        indiceEstado: j,
        idEstado: estado.id,
        sumaTransicion: sumasTransicion[j] ?? null,
        probabilidadEmision: bjo,
        valor: valDir,
        valorEscalado: valoresEscalados[j]!,
        textoCalculo,
      });
    }

    const latexPaso = esInicializacion
      ? `\\alpha_1(i) = \\pi_i \\, b_i(O_1 = \\text{${idObs}})`
      : `\\alpha_{${t}}(j) = \\left[\\sum_{i=1}^{${n}} \\alpha_{${t - 1}}(i)\\, a_{ij}\\right] b_j(O_{${t}} = \\text{${idObs}})`;

    pasos.push({
      t,
      idObservacion: idObs,
      indiceObservacion: idxObs,
      esInicializacion,
      celdas,
      factorEscala,
      sumaDirecta,
      latexPaso,
    });

    // Avanzamos el estado previo para la siguiente iteración t + 1
    alphaDirectoPrevio = valoresDirectos;
    alphaEscPrevio = valoresEscalados;
  }

  // PASO 3 — Terminación: P(O | λ) = ∑_{i=1}^N α_T(i)
  // Si la suma directa colapsó a 0 por underflow (pero la secuencia es posible), se recupera con exp(ln P)
  const sumaFinalDirecta = pasos[pasos.length - 1]?.sumaDirecta ?? 0;
  const huboUnderflowDirecto = !esSecuenciaImposible && sumaFinalDirecta === 0;
  const probabilidad = esSecuenciaImposible
    ? 0
    : huboUnderflowDirecto
      ? Math.exp(logProbabilidad)
      : sumaFinalDirecta;

  return {
    observaciones: [...observaciones],
    indicesObservaciones: indicesObs,
    pasos,
    probabilidad,
    logProbabilidad,
    esSecuenciaImposible,
    huboUnderflowDirecto,
  };
}
