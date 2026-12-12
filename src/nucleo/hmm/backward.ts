import { formatearNumeroAcademico } from '../factor/operaciones';
import { enumerarSecuenciasHmm } from './enumeracionHmm';
import { ejecutarForward } from './forward';
import { seleccionarAlgoritmoPorProblema } from './selectorAlgoritmo';
import type {
  CeldaBackward,
  ModeloHMM,
  PasoTiempoBackward,
  ResultadoEvaluacionHmm,
  TrazaBackwardHmm,
} from './tipos';
import { mapearIndicesObservaciones, validarEntradaEjecucionHmm } from './validadores';

/**
 * Ejecuta el algoritmo Backward (β_t(i)) desde t = T hasta t = 1 (notación de Rabiner).
 * Si se proveen `factoresEscala` de Forward, calcula además β̂_t(i) escalado para Baum-Welch.
 */
export function ejecutarBackward(
  modelo: ModeloHMM,
  observaciones: readonly string[],
  factoresEscala?: readonly number[],
): TrazaBackwardHmm {
  const n = modelo.estados.length;
  const tTotal = observaciones.length;
  const indicesObs = mapearIndicesObservaciones(modelo, observaciones);
  const pasos: PasoTiempoBackward[] = new Array<PasoTiempoBackward>(tTotal);

  let betaDirectoSig: number[] = new Array<number>(n).fill(1);
  let betaEscSig: number[] = new Array<number>(n).fill(1);

  for (let idxT = tTotal - 1; idxT >= 0; idxT -= 1) {
    const t = idxT + 1;
    const esInicializacion = idxT === tTotal - 1;
    const cT = factoresEscala?.[idxT] ?? 1;

    const valoresDirectos = new Array<number>(n).fill(1);
    const valoresEscalados = new Array<number>(n).fill(cT);

    if (!esInicializacion) {
      const idxObsSig = indicesObs[idxT + 1]!;
      for (let i = 0; i < n; i += 1) {
        let sumaDir = 0;
        let sumaEsc = 0;
        for (let j = 0; j < n; j += 1) {
          const factor = modelo.A[i]![j]! * modelo.B[j]![idxObsSig]!;
          sumaDir += factor * betaDirectoSig[j]!;
          sumaEsc += factor * betaEscSig[j]!;
        }
        valoresDirectos[i] = sumaDir;
        valoresEscalados[i] = cT * sumaEsc;
      }
    }

    const celdas: CeldaBackward[] = [];
    for (let i = 0; i < n; i += 1) {
      const estado = modelo.estados[i]!;
      const valDir = valoresDirectos[i]!;
      let textoCalculo = '1.0000 (condición de frontera t = T)';

      if (!esInicializacion) {
        const idxObsSig = indicesObs[idxT + 1]!;
        const terminos = modelo.estados.map((_, j) => {
          const aij = formatearNumeroAcademico(modelo.A[i]![j]!);
          const bjo = formatearNumeroAcademico(modelo.B[j]![idxObsSig]!);
          const betaSig = formatearNumeroAcademico(betaDirectoSig[j]!);
          return `${aij}×${bjo}×${betaSig}`;
        });
        textoCalculo = `${terminos.join(' + ')} = ${formatearNumeroAcademico(valDir)}`;
      }

      celdas.push({
        indiceEstado: i,
        idEstado: estado.id,
        valor: valDir,
        valorEscalado: valoresEscalados[i]!,
        textoCalculo,
      });
    }

    const idObs = observaciones[idxT]!;
    const idObsSig = observaciones[idxT + 1];
    const latexPaso = esInicializacion
      ? `\\beta_{${t}}(i) = 1`
      : `\\beta_{${t}}(i) = \\sum_{j=1}^{${n}} a_{ij}\\, b_j(O_{${t + 1}} = \\text{${idObsSig ?? ''}})\\, \\beta_{${t + 1}}(j)`;

    pasos[idxT] = {
      t,
      idObservacion: idObs,
      indiceObservacion: indicesObs[idxT]!,
      esInicializacion,
      celdas,
      latexPaso,
    };

    betaDirectoSig = valoresDirectos;
    betaEscSig = valoresEscalados;
  }

  let probabilidad = 0;
  const idxObs1 = indicesObs[0]!;
  for (let i = 0; i < n; i += 1) {
    probabilidad += modelo.pi[i]! * modelo.B[i]![idxObs1]! * betaDirectoSig[i]!;
  }

  const huboUnderflowDirecto =
    probabilidad === 0 && betaDirectoSig.every((v) => v === 0);

  return {
    observaciones: [...observaciones],
    pasos,
    probabilidad,
    huboUnderflowDirecto,
  };
}

/**
 * Resuelve el Problema 1 de HMM (Evaluación P(O | λ)) aplicando automáticamente
 * el algoritmo Forward, complementado con Backward y verificación por enumeración cuando N^T <= 4096.
 */
export function ejecutarEvaluacionHmm(
  modelo: ModeloHMM,
  observaciones: readonly string[],
): ResultadoEvaluacionHmm {
  const errores = validarEntradaEjecucionHmm(modelo, observaciones);
  if (errores.length > 0) {
    return { exito: false, errores };
  }

  const decisionAlgoritmo = seleccionarAlgoritmoPorProblema('evaluacion-hmm');
  const forward = ejecutarForward(modelo, observaciones);
  const factoresEscala = forward.pasos.map((p) => p.factorEscala);
  const backward = ejecutarBackward(modelo, observaciones, factoresEscala);

  const diferenciaForwardBackward = Math.abs(forward.probabilidad - backward.probabilidad);
  const escalaComparacion = Math.max(1e-12, Math.abs(forward.probabilidad));
  const coincideForwardBackward =
    (forward.esSecuenciaImposible && backward.probabilidad === 0) ||
    (forward.huboUnderflowDirecto && backward.huboUnderflowDirecto) ||
    diferenciaForwardBackward <= 1e-10 * escalaComparacion;

  const totalRutas = modelo.estados.length ** observaciones.length;
  let verdadFundamental:
    | {
        readonly verificado: boolean;
        readonly diferenciaAbsoluta: number;
        readonly rutasEnumeradas: number;
        readonly probabilidadEnumeracion: number;
      }
    | undefined;

  if (Number.isFinite(totalRutas) && totalRutas <= 4096) {
    const enumeracion = enumerarSecuenciasHmm(modelo, observaciones);
    const diferenciaAbsoluta = Math.abs(forward.probabilidad - enumeracion.probabilidadTotal);
    verdadFundamental = {
      verificado: diferenciaAbsoluta <= 1e-11,
      diferenciaAbsoluta,
      rutasEnumeradas: enumeracion.rutasEnumeradas,
      probabilidadEnumeracion: enumeracion.probabilidadTotal,
    };
  }

  return {
    exito: true,
    valor: {
      decisionAlgoritmo,
      modelo,
      forward,
      backward,
      probabilidad: forward.probabilidad,
      logProbabilidad: forward.logProbabilidad,
      esSecuenciaImposible: forward.esSecuenciaImposible,
      verificacion: {
        diferenciaForwardBackward,
        coincideForwardBackward,
        ...(verdadFundamental !== undefined ? { verdadFundamental } : {}),
      },
    },
  };
}
