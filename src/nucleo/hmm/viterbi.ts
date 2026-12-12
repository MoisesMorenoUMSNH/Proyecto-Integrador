import { formatearNumeroAcademico } from '../factor/operaciones';
import { enumerarSecuenciasHmm } from './enumeracionHmm';
import { ejecutarForward } from './forward';
import { seleccionarAlgoritmoPorProblema } from './selectorAlgoritmo';
import type {
  CandidatoTransicionViterbi,
  CeldaViterbi,
  ModeloHMM,
  OpcionesViterbi,
  PasoBacktrackingViterbi,
  PasoTiempoViterbi,
  ResultadoViterbiHmm,
} from './tipos';
import { mapearIndicesObservaciones, validarEntradaEjecucionHmm } from './validadores';

function logSeguro(probabilidad: number): number {
  return probabilidad > 0 ? Math.log(probabilidad) : -Infinity;
}

/**
 * Ejecuta el algoritmo de Viterbi (δ_t(j), ψ_t(j)) en notación de Rabiner (t = 1..T)
 * para encontrar la secuencia oculta óptima Q* = argmax_Q P(Q, O | λ).
 */
export function ejecutarViterbi(
  modelo: ModeloHMM,
  observaciones: readonly string[],
  opciones: OpcionesViterbi = {},
): ResultadoViterbiHmm {
  const errores = validarEntradaEjecucionHmm(modelo, observaciones);
  if (errores.length > 0) {
    return { exito: false, errores };
  }

  const usoLogaritmo = opciones.usarLogaritmo ?? false;
  const n = modelo.estados.length;
  const tTotal = observaciones.length;
  const indicesObs = mapearIndicesObservaciones(modelo, observaciones);
  const pasos: PasoTiempoViterbi[] = [];

  let deltaPrevio = new Array<number>(n).fill(0);
  let logDeltaPrevio = new Array<number>(n).fill(-Infinity);

  for (let idxT = 0; idxT < tTotal; idxT += 1) {
    const t = idxT + 1;
    const idxObs = indicesObs[idxT]!;
    const idObs = observaciones[idxT]!;
    const esInicializacion = idxT === 0;

    const deltaActual = new Array<number>(n).fill(0);
    const logDeltaActual = new Array<number>(n).fill(-Infinity);
    const celdas: CeldaViterbi[] = [];

    for (let j = 0; j < n; j += 1) {
      const estadoDestino = modelo.estados[j]!;
      const bjo = modelo.B[j]![idxObs]!;

      if (esInicializacion) {
        const piJ = modelo.pi[j]!;
        const delta = piJ * bjo;
        const logDelta = logSeguro(piJ) + logSeguro(bjo);
        deltaActual[j] = delta;
        logDeltaActual[j] = logDelta;

        celdas.push({
          indiceEstado: j,
          idEstado: estadoDestino.id,
          delta,
          logDelta,
          indicePrevio: null,
          idEstadoPrevio: null,
          indicePrevioRabiner: 0,
          maximoTransicion: null,
          probabilidadEmision: bjo,
          candidatos: [],
          textoCalculo: `${formatearNumeroAcademico(piJ)} × ${formatearNumeroAcademico(bjo)} = ${formatearNumeroAcademico(delta)}`,
        });
      } else {
        const candidatos: CandidatoTransicionViterbi[] = [];
        let hayProductoDirectoPositivo = false;
        let hayLogFinito = false;

        for (let i = 0; i < n; i += 1) {
          const dPrev = deltaPrevio[i]!;
          const aij = modelo.A[i]![j]!;
          const producto = dPrev * aij;
          const logProducto = logDeltaPrevio[i]! + logSeguro(aij);
          if (producto > 0) hayProductoDirectoPositivo = true;
          if (Number.isFinite(logProducto)) hayLogFinito = true;

          candidatos.push({
            indiceOrigen: i,
            idEstadoOrigen: modelo.estados[i]!.id,
            deltaPrevio: dPrev,
            aij,
            producto,
            logProducto,
          });
        }

        const compararEnLog = usoLogaritmo || (!hayProductoDirectoPositivo && hayLogFinito);
        let indiceMejor = 0;
        for (let i = 1; i < n; i += 1) {
          const mejor = candidatos[indiceMejor]!;
          const actual = candidatos[i]!;
          if (compararEnLog) {
            if (actual.logProducto > mejor.logProducto) {
              indiceMejor = i;
            }
          } else if (actual.producto > mejor.producto) {
            indiceMejor = i;
          }
        }

        const ganador = candidatos[indiceMejor]!;
        const delta = ganador.producto * bjo;
        const logDelta = ganador.logProducto + logSeguro(bjo);
        deltaActual[j] = delta;
        logDeltaActual[j] = logDelta;

        const detalleCandidatos = candidatos
          .map((c) => `${c.idEstadoOrigen}:${formatearNumeroAcademico(c.producto)}`)
          .join(', ');
        const textoCalculo = `máx(${detalleCandidatos}) × ${formatearNumeroAcademico(bjo)} = ${formatearNumeroAcademico(delta)} [ψ=${ganador.idEstadoOrigen}]`;

        celdas.push({
          indiceEstado: j,
          idEstado: estadoDestino.id,
          delta,
          logDelta,
          indicePrevio: ganador.indiceOrigen,
          idEstadoPrevio: ganador.idEstadoOrigen,
          indicePrevioRabiner: ganador.indiceOrigen + 1,
          maximoTransicion: ganador.producto,
          probabilidadEmision: bjo,
          candidatos,
          textoCalculo,
        });
      }
    }

    const latexPaso = esInicializacion
      ? `\\delta_1(i) = \\pi_i \\, b_i(O_1 = \\text{${idObs}}), \\quad \\psi_1(i) = 0`
      : usoLogaritmo
        ? `\\ln\\delta_{${t}}(j) = \\max_{1\\le i\\le ${n}}\\left[\\ln\\delta_{${t - 1}}(i) + \\ln a_{ij}\\right] + \\ln b_j(O_{${t}} = \\text{${idObs}})`
        : `\\delta_{${t}}(j) = \\left[\\max_{1\\le i\\le ${n}} \\delta_{${t - 1}}(i)\\, a_{ij}\\right] b_j(O_{${t}} = \\text{${idObs}})`;

    pasos.push({
      t,
      idObservacion: idObs,
      indiceObservacion: idxObs,
      esInicializacion,
      celdas,
      latexPaso,
    });

    deltaPrevio = deltaActual;
    logDeltaPrevio = logDeltaActual;
  }

  // Terminación en t = T
  const hayDeltaFinalPositivo = deltaPrevio.some((v) => v > 0);
  const hayLogFinalFinito = logDeltaPrevio.some((v) => Number.isFinite(v));
  const terminarEnLog = usoLogaritmo || (!hayDeltaFinalPositivo && hayLogFinalFinito);

  let indiceEstadoFinal = 0;
  for (let i = 1; i < n; i += 1) {
    if (terminarEnLog) {
      if (logDeltaPrevio[i]! > logDeltaPrevio[indiceEstadoFinal]!) {
        indiceEstadoFinal = i;
      }
    } else if (deltaPrevio[i]! > deltaPrevio[indiceEstadoFinal]!) {
      indiceEstadoFinal = i;
    }
  }

  const logProbabilidadOptima = logDeltaPrevio[indiceEstadoFinal]!;
  const esSecuenciaImposible = !Number.isFinite(logProbabilidadOptima);
  const deltaFinalDirecto = deltaPrevio[indiceEstadoFinal]!;
  const probabilidadOptima = esSecuenciaImposible
    ? 0
    : deltaFinalDirecto > 0
      ? deltaFinalDirecto
      : Math.exp(logProbabilidadOptima);

  // Backtracking de t = T hacia t = 1
  const indicesOptimos = new Array<number>(tTotal);
  const pasosBacktracking: PasoBacktrackingViterbi[] = [];
  let cursorIndice = indiceEstadoFinal;
  let indiceSiguiente: number | null = null;
  let idSiguiente: string | null = null;

  for (let idxT = tTotal - 1; idxT >= 0; idxT -= 1) {
    indicesOptimos[idxT] = cursorIndice;
    const celda = pasos[idxT]!.celdas[cursorIndice]!;
    const estado = modelo.estados[cursorIndice]!;

    pasosBacktracking.push({
      t: idxT + 1,
      idObservacion: observaciones[idxT]!,
      indiceEstado: cursorIndice,
      idEstado: estado.id,
      nombreEstado: estado.nombre,
      delta: celda.delta,
      logDelta: celda.logDelta,
      indiceSiguienteElegido: indiceSiguiente,
      idEstadoSiguienteElegido: idSiguiente,
    });

    indiceSiguiente = cursorIndice;
    idSiguiente = estado.id;
    cursorIndice = celda.indicePrevio ?? 0;
  }

  const forward = ejecutarForward(modelo, observaciones);
  const probabilidadCondicionalOptima =
    esSecuenciaImposible || forward.esSecuenciaImposible
      ? 0
      : Math.min(1, Math.exp(logProbabilidadOptima - forward.logProbabilidad));

  const idsOptimos = indicesOptimos.map((idx) => modelo.estados[idx]!.id);
  const totalRutas = n ** tTotal;
  let verificacion:
    | {
        readonly verificado: boolean;
        readonly rutasEnumeradas: number;
        readonly mejorSecuenciaEnumeracion: readonly string[];
        readonly mejorProbabilidadEnumeracion: number;
        readonly diferenciaAbsoluta: number;
      }
    | undefined;

  if (Number.isFinite(totalRutas) && totalRutas <= 4096) {
    const enumeracion = enumerarSecuenciasHmm(modelo, observaciones);
    const diferenciaAbsoluta = Math.abs(
      probabilidadOptima - enumeracion.mejorProbabilidad,
    );
    const coincideRuta =
      esSecuenciaImposible ||
      (idsOptimos.length === enumeracion.mejorSecuenciaIds.length &&
        idsOptimos.every((id, idx) => id === enumeracion.mejorSecuenciaIds[idx]));

    verificacion = {
      verificado: coincideRuta && diferenciaAbsoluta <= 1e-11,
      rutasEnumeradas: enumeracion.rutasEnumeradas,
      mejorSecuenciaEnumeracion: enumeracion.mejorSecuenciaIds,
      mejorProbabilidadEnumeracion: enumeracion.mejorProbabilidad,
      diferenciaAbsoluta,
    };
  }

  return {
    exito: true,
    valor: {
      decisionAlgoritmo: seleccionarAlgoritmoPorProblema('decodificacion-hmm'),
      modelo,
      observaciones: [...observaciones],
      usoLogaritmo,
      pasos,
      pasosBacktracking,
      secuenciaOptima: {
        ids: idsOptimos,
        indices: indicesOptimos,
        indicesRabiner: indicesOptimos.map((idx) => idx + 1),
        nombres: indicesOptimos.map((idx) => modelo.estados[idx]!.nombre),
      },
      probabilidadOptima,
      logProbabilidadOptima,
      probabilidadCondicionalOptima,
      esSecuenciaImposible,
      ...(verificacion !== undefined ? { verificacion } : {}),
    },
  };
}
