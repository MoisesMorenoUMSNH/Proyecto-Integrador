import { ejecutarBackward } from './backward';
import { ejecutarForward } from './forward';
import { seleccionarAlgoritmoPorProblema } from './selectorAlgoritmo';
import {
  DEFAULT_MAX_ITERACIONES_BAUM_WELCH,
  DEFAULT_TOLERANCIA_BAUM_WELCH,
  MAX_ITERACIONES_BAUM_WELCH,
  type ConfiguracionBaumWelch,
  type ModeloHMM,
  type MotivoParadaBaumWelch,
  type ProblemaValidacionHmm,
  type PuntoConvergenciaBaumWelch,
  type ResultadoBaumWelchHmm,
  type TrazaBackwardHmm,
  type TrazaForwardHmm,
  type TrazaIteracionBaumWelch,
} from './tipos';
import {
  normalizarVectorProbabilidad,
  validarEntradaEjecucionHmm,
} from './validadores';

function validarConfiguracionBaumWelch(
  maxIteraciones: number,
  tolerancia: number,
): ProblemaValidacionHmm[] {
  const errores: ProblemaValidacionHmm[] = [];
  if (
    !Number.isInteger(maxIteraciones) ||
    maxIteraciones < 1 ||
    maxIteraciones > MAX_ITERACIONES_BAUM_WELCH
  ) {
    errores.push({
      codigo: 'HMM_PARAMETROS_BAUM_WELCH_INVALIDOS',
      severidad: 'error',
      mensaje: `El máximo de iteraciones (${String(maxIteraciones)}) debe ser un entero entre 1 y ${MAX_ITERACIONES_BAUM_WELCH}.`,
    });
  }
  if (!Number.isFinite(tolerancia) || tolerancia <= 0) {
    errores.push({
      codigo: 'HMM_PARAMETROS_BAUM_WELCH_INVALIDOS',
      severidad: 'error',
      mensaje: `La tolerancia de convergencia (${String(tolerancia)}) debe ser un número positivo finito.`,
    });
  }
  return errores;
}

interface ResultadoPasoE {
  readonly gamma: number[][];
  readonly xi: number[][][];
}

function calcularPasoE(
  modelo: ModeloHMM,
  forward: TrazaForwardHmm,
  backward: TrazaBackwardHmm,
): ResultadoPasoE {
  const n = modelo.estados.length;
  const tTotal = forward.observaciones.length;
  const xi: number[][][] = [];
  const gamma: number[][] = new Array<number[]>(tTotal);

  for (let idxT = 0; idxT < tTotal - 1; idxT += 1) {
    const pasoF = forward.pasos[idxT]!;
    const pasoBSig = backward.pasos[idxT + 1]!;
    const idxObsSig = pasoBSig.indiceObservacion;

    const matrizXi = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    let sumaTotal = 0;

    for (let i = 0; i < n; i += 1) {
      const alphaEscI = pasoF.celdas[i]!.valorEscalado;
      for (let j = 0; j < n; j += 1) {
        const val =
          alphaEscI *
          modelo.A[i]![j]! *
          modelo.B[j]![idxObsSig]! *
          pasoBSig.celdas[j]!.valorEscalado;
        matrizXi[i]![j] = val;
        sumaTotal += val;
      }
    }

    const filaGamma = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i += 1) {
      let sumaFila = 0;
      for (let j = 0; j < n; j += 1) {
        if (sumaTotal > 0) {
          matrizXi[i]![j] = matrizXi[i]![j]! / sumaTotal;
        }
        sumaFila += matrizXi[i]![j]!;
      }
      filaGamma[i] = sumaFila;
    }

    xi.push(matrizXi);
    gamma[idxT] = filaGamma;
  }

  // En t = T: γ_T(i) ∝ α̂_T(i) * β̂_T(i)
  const ultimoIdx = tTotal - 1;
  const pasoFT = forward.pasos[ultimoIdx]!;
  const pasoBT = backward.pasos[ultimoIdx]!;
  const productosT = Array.from(
    { length: n },
    (_, i) => pasoFT.celdas[i]!.valorEscalado * pasoBT.celdas[i]!.valorEscalado,
  );
  gamma[ultimoIdx] = normalizarVectorProbabilidad(productosT);

  return { gamma, xi };
}

interface ResultadoPasoM {
  readonly modeloActualizado: ModeloHMM;
  readonly sumasGammaT1aTMinus1: number[];
  readonly sumasGammaT1aT: number[];
}

function ejecutarPasoM(
  modeloPrevio: ModeloHMM,
  indicesObs: readonly number[],
  gamma: readonly (readonly number[])[],
  xi: readonly (readonly (readonly number[])[])[],
): ResultadoPasoM {
  const n = modeloPrevio.estados.length;
  const m = modeloPrevio.simbolos.length;
  const tTotal = indicesObs.length;

  const nuevaPi = normalizarVectorProbabilidad(gamma[0]!);
  const sumasGammaT1aTMinus1 = new Array<number>(n).fill(0);
  const sumasGammaT1aT = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i += 1) {
    let sumaParcial = 0;
    for (let idxT = 0; idxT < tTotal - 1; idxT += 1) {
      sumaParcial += gamma[idxT]![i]!;
    }
    sumasGammaT1aTMinus1[i] = sumaParcial;
    sumasGammaT1aT[i] = sumaParcial + gamma[tTotal - 1]![i]!;
  }

  const nuevaA: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const denomA = sumasGammaT1aTMinus1[i]!;
    if (tTotal <= 1 || denomA <= 0) {
      nuevaA.push([...modeloPrevio.A[i]!]);
    } else {
      const fila = new Array<number>(n).fill(0);
      for (let j = 0; j < n; j += 1) {
        let num = 0;
        for (let idxT = 0; idxT < tTotal - 1; idxT += 1) {
          num += xi[idxT]![i]![j]!;
        }
        fila[j] = num / denomA;
      }
      nuevaA.push(normalizarVectorProbabilidad(fila));
    }
  }

  const nuevaB: number[][] = [];
  for (let i = 0; i < n; i += 1) {
    const denomB = sumasGammaT1aT[i]!;
    if (denomB <= 0) {
      nuevaB.push([...modeloPrevio.B[i]!]);
    } else {
      const fila = new Array<number>(m).fill(0);
      for (let k = 0; k < m; k += 1) {
        let num = 0;
        for (let idxT = 0; idxT < tTotal; idxT += 1) {
          if (indicesObs[idxT] === k) {
            num += gamma[idxT]![i]!;
          }
        }
        fila[k] = num / denomB;
      }
      nuevaB.push(normalizarVectorProbabilidad(fila));
    }
  }

  return {
    modeloActualizado: {
      ...modeloPrevio,
      pi: nuevaPi,
      A: nuevaA,
      B: nuevaB,
    },
    sumasGammaT1aTMinus1,
    sumasGammaT1aT,
  };
}

/**
 * Ejecuta el algoritmo de Baum-Welch (EM / Forward-Backward) sobre una secuencia observada O.
 * Conserva inmutable el modelo inicial λ^(0) y registra todas las iteraciones hasta convergencia.
 */
export function ejecutarBaumWelch(
  modelo: ModeloHMM,
  observaciones: readonly string[],
  configuracion: ConfiguracionBaumWelch = {},
): ResultadoBaumWelchHmm {
  const maxIteraciones =
    configuracion.maxIteraciones ?? DEFAULT_MAX_ITERACIONES_BAUM_WELCH;
  const tolerancia = configuracion.tolerancia ?? DEFAULT_TOLERANCIA_BAUM_WELCH;

  const errores = [
    ...validarEntradaEjecucionHmm(modelo, observaciones),
    ...validarConfiguracionBaumWelch(maxIteraciones, tolerancia),
  ];
  if (errores.length > 0) {
    return { exito: false, errores };
  }

  const decisionAlgoritmo = seleccionarAlgoritmoPorProblema('aprendizaje-hmm');
  let modeloActual = modelo;
  let forwardActual = ejecutarForward(modeloActual, observaciones);

  const historialVerosimilitud: PuntoConvergenciaBaumWelch[] = [
    {
      iteracion: 0,
      probabilidad: forwardActual.probabilidad,
      logProbabilidad: forwardActual.logProbabilidad,
      deltaLogProbabilidad: null,
    },
  ];

  if (forwardActual.esSecuenciaImposible) {
    return {
      exito: true,
      valor: {
        decisionAlgoritmo,
        modeloInicial: modelo,
        modeloAprendido: modelo,
        observaciones: [...observaciones],
        configuracion: { maxIteraciones, tolerancia },
        iteraciones: [],
        historialVerosimilitud,
        convergio: false,
        motivoParada: 'verosimilitud-inicial-nula',
        esMonotona: true,
      },
    };
  }

  const iteraciones: TrazaIteracionBaumWelch[] = [];
  let convergio = false;
  let motivoParada: MotivoParadaBaumWelch = 'maximo-iteraciones';
  let esMonotona = true;

  for (let iter = 1; iter <= maxIteraciones; iter += 1) {
    const factoresEscala = forwardActual.pasos.map((p) => p.factorEscala);
    const backwardActual = ejecutarBackward(
      modeloActual,
      observaciones,
      factoresEscala,
    );

    const { gamma, xi } = calcularPasoE(modeloActual, forwardActual, backwardActual);
    const { modeloActualizado, sumasGammaT1aTMinus1, sumasGammaT1aT } =
      ejecutarPasoM(modeloActual, forwardActual.indicesObservaciones, gamma, xi);

    const forwardNuevo = ejecutarForward(modeloActualizado, observaciones);
    const deltaLogProbabilidad =
      forwardNuevo.logProbabilidad - forwardActual.logProbabilidad;

    if (deltaLogProbabilidad < -1e-11) {
      esMonotona = false;
    }

    iteraciones.push({
      iteracion: iter,
      modeloPrevio: modeloActual,
      modeloActualizado,
      forward: forwardActual,
      backward: backwardActual,
      gamma,
      xi,
      sumasGammaT1aTMinus1,
      sumasGammaT1aT,
      logProbabilidadPrevia: forwardActual.logProbabilidad,
      logProbabilidadNueva: forwardNuevo.logProbabilidad,
      probabilidadPrevia: forwardActual.probabilidad,
      probabilidadNueva: forwardNuevo.probabilidad,
      deltaLogProbabilidad,
      latexPaso: `\\text{Iteración ${iter}}: \\; \\ln P(O\\mid \\lambda^{(${iter})}) = ${forwardNuevo.logProbabilidad.toFixed(6)} \\; (\\Delta = ${deltaLogProbabilidad >= 0 ? '+' : ''}${deltaLogProbabilidad.toExponential(3)})`,
    });

    historialVerosimilitud.push({
      iteracion: iter,
      probabilidad: forwardNuevo.probabilidad,
      logProbabilidad: forwardNuevo.logProbabilidad,
      deltaLogProbabilidad,
    });

    modeloActual = modeloActualizado;
    forwardActual = forwardNuevo;

    if (Math.abs(deltaLogProbabilidad) < tolerancia) {
      convergio = true;
      motivoParada = 'convergencia-tolerancia';
      break;
    }
  }

  return {
    exito: true,
    valor: {
      decisionAlgoritmo,
      modeloInicial: modelo,
      modeloAprendido: modeloActual,
      observaciones: [...observaciones],
      configuracion: { maxIteraciones, tolerancia },
      iteraciones,
      historialVerosimilitud,
      convergio,
      motivoParada,
      esMonotona,
    },
  };
}
