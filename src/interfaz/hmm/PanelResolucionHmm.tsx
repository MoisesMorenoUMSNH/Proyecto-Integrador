//Autor Leonardo Soria Raya
import { BookOpen, Check, ChevronRight } from 'lucide-react';
import {
  MAX_ITERACIONES_BAUM_WELCH,
  formatearNumeroAcademico,
  type TipoProblemaHmm,
} from '../../nucleo';
import { FormulaMatematica } from '../FormulaMatematica';
import { useStoreHmm } from '../store/useStoreHmm';
import { useStoreSesion } from '../store/useStoreSesion';

/**
 * Panel derecho compacto de HMM: encabezado breve del algoritmo asignado,
 * botón de ejecución inmediato y resultados verificables.
 */
export function PanelResolucionHmm() {
  const decisionActual = useStoreSesion((s) => s.decisionActual);

  const modelo = useStoreHmm((s) => s.modelo);
  const observaciones = useStoreHmm((s) => s.observaciones);
  const problemasModelo = useStoreHmm((s) => s.problemasModelo);
  const problemasSecuencia = useStoreHmm((s) => s.problemasSecuencia);
  const erroresEjecucion = useStoreHmm((s) => s.erroresEjecucion);
  const usarLogaritmoViterbi = useStoreHmm((s) => s.usarLogaritmoViterbi);
  const maxIteraciones = useStoreHmm((s) => s.maxIteracionesBaumWelch);
  const tolerancia = useStoreHmm((s) => s.toleranciaBaumWelch);
  const trazaEvaluacion = useStoreHmm((s) => s.trazaEvaluacion);
  const trazaViterbi = useStoreHmm((s) => s.trazaViterbi);
  const trazaBaumWelch = useStoreHmm((s) => s.trazaBaumWelch);

  const establecerUsarLogaritmoViterbi = useStoreHmm(
    (s) => s.establecerUsarLogaritmoViterbi,
  );
  const establecerMaxIteraciones = useStoreHmm(
    (s) => s.establecerMaxIteracionesBaumWelch,
  );
  const establecerTolerancia = useStoreHmm(
    (s) => s.establecerToleranciaBaumWelch,
  );
  const ejecutarProblemaHmm = useStoreHmm((s) => s.ejecutarProblemaHmm);
  const aplicarParametrosAprendidos = useStoreHmm(
    (s) => s.aplicarParametrosAprendidos,
  );
  const establecerMostrarModalTraza = useStoreHmm(
    (s) => s.establecerMostrarModalTraza,
  );

  const tipoProblema: TipoProblemaHmm =
    decisionActual.tipoProblema === 'inferencia-red-bayesiana'
      ? 'evaluacion-hmm'
      : decisionActual.tipoProblema;

  const tieneErroresEntrada =
    problemasModelo.length > 0 || problemasSecuencia.length > 0;

  const trazaActivaDisponible =
    (tipoProblema === 'evaluacion-hmm' && trazaEvaluacion !== null) ||
    (tipoProblema === 'decodificacion-hmm' && trazaViterbi !== null) ||
    (tipoProblema === 'aprendizaje-hmm' && trazaBaumWelch !== null);

  const textoBotonCalcular =
    tipoProblema === 'evaluacion-hmm'
      ? 'Calcular P(O | λ)'
      : tipoProblema === 'decodificacion-hmm'
        ? 'Decodificar Q*'
        : 'Entrenar modelo';

  return (
    <aside
      aria-label="Resolución y algoritmo HMM seleccionado"
      className="flex h-full flex-col overflow-y-auto bg-white p-3.5 space-y-3.5 border-l border-slate-200"
    >
      <div className="border-b border-slate-200 pb-2.5 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-bold text-slate-950">
            {decisionActual.nombreAlgoritmo}
          </h2>
          <span className="numeros-tabulares font-mono text-[11px] text-slate-500 shrink-0">
            N={modelo.estados.length}, T={observaciones.length}
          </span>
        </div>

        <details className="group text-[11px] text-slate-600">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 font-medium text-slate-600 hover:text-blue-700">
            <ChevronRight
              className="h-3 w-3 transition-transform group-open:rotate-90"
              aria-hidden="true"
            />
            <span>Ver fórmula</span>
          </summary>
          <div className="contenedor-katex mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 overflow-x-auto">
            <FormulaMatematica
              latex={decisionActual.formulaObjetivoLatex}
              display
            />
          </div>
        </details>
      </div>

      {/* Controles y botón de ejecución visibles de inmediato */}
      <div className="space-y-2">
        {tipoProblema === 'decodificacion-hmm' && (
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={usarLogaritmoViterbi}
              onChange={(e) => establecerUsarLogaritmoViterbi(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
            />
            <span>Comparar en espacio logarítmico (ln δ)</span>
          </label>
        )}

        {tipoProblema === 'aprendizaje-hmm' && (
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-[11px] font-medium text-slate-700">
              <span>Máx. iteraciones</span>
              <input
                type="number"
                min={1}
                max={MAX_ITERACIONES_BAUM_WELCH}
                value={maxIteraciones}
                onChange={(e) =>
                  establecerMaxIteraciones(Number(e.target.value) || 25)
                }
                className="numeros-tabulares w-full rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-[11px] font-medium text-slate-700">
              <span>Tolerancia</span>
              <input
                type="number"
                step="1e-6"
                min="1e-12"
                value={tolerancia}
                onChange={(e) =>
                  establecerTolerancia(Number(e.target.value) || 1e-6)
                }
                className="numeros-tabulares w-full rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>
        )}

        <button
          type="button"
          onClick={() => ejecutarProblemaHmm(tipoProblema)}
          disabled={tieneErroresEntrada}
          className="w-full h-9 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
        >
          {textoBotonCalcular}
        </button>

        {erroresEjecucion.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-2 text-[11px] text-red-800 space-y-0.5"
          >
            {erroresEjecucion.map((err, i) => (
              <p key={i}>{err.mensaje}</p>
            ))}
          </div>
        )}
      </div>

      {/* Resultados Evaluación */}
      {tipoProblema === 'evaluacion-hmm' && trazaEvaluacion && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">Resultado</span>
            <span className="text-[11px] font-medium text-emerald-700">
              {trazaEvaluacion.verificacion.coincideForwardBackward
                ? 'Forward = Backward'
                : 'Revisar'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <span className="font-sans text-[10px] text-slate-500 block">
                P(O | λ)
              </span>
              <span className="numeros-tabulares font-bold text-blue-700">
                {formatearNumeroAcademico(trazaEvaluacion.probabilidad)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <span className="font-sans text-[10px] text-slate-500 block">
                ln P(O | λ)
              </span>
              <span className="numeros-tabulares font-bold text-slate-900">
                {Number.isFinite(trazaEvaluacion.logProbabilidad)
                  ? trazaEvaluacion.logProbabilidad.toFixed(4)
                  : '−∞'}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            {trazaEvaluacion.forward.pasos[
              trazaEvaluacion.forward.pasos.length - 1
            ]?.celdas.map((celda) => (
              <div
                key={celda.idEstado}
                className="flex items-center justify-between border-b border-slate-200/70 py-0.5 font-mono text-xs last:border-b-0"
              >
                <span className="text-slate-700">α_T({celda.idEstado})</span>
                <span className="numeros-tabulares font-semibold text-slate-900">
                  {formatearNumeroAcademico(celda.valor)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resultados Viterbi */}
      {tipoProblema === 'decodificacion-hmm' && trazaViterbi && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">Secuencia Óptima Q*</span>
            {trazaViterbi.verificacion && (
              <span className="text-[11px] font-medium text-emerald-700">
                {trazaViterbi.verificacion.verificado ? 'Verificado' : 'Revisar'}
              </span>
            )}
          </div>

          {trazaViterbi.esSecuenciaImposible ? (
            <p className="text-xs text-amber-800">
              No existe trayectoria con probabilidad positiva.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1">
                {trazaViterbi.secuenciaOptima.ids.map((idEst, idx) => (
                  <span
                    key={`${idEst}-${idx}`}
                    className="numeros-tabulares rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-900"
                  >
                    {trazaViterbi.observaciones[idx]} → {idEst}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <div className="rounded-lg border border-slate-200 bg-white p-2">
                  <span className="font-sans text-[10px] text-slate-500 block">
                    P(Q*, O | λ)
                  </span>
                  <span className="numeros-tabulares font-bold text-emerald-800">
                    {formatearNumeroAcademico(trazaViterbi.probabilidadOptima)}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-2">
                  <span className="font-sans text-[10px] text-slate-500 block">
                    P(Q* | O, λ)
                  </span>
                  <span className="numeros-tabulares font-bold text-slate-900">
                    {(trazaViterbi.probabilidadCondicionalOptima * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Resultados Baum-Welch */}
      {tipoProblema === 'aprendizaje-hmm' && trazaBaumWelch && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">
              Resultado Baum-Welch
            </span>
            <span className="font-mono text-[11px] text-slate-600">
              {trazaBaumWelch.iteraciones.length} iter.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <span className="font-sans text-[10px] text-slate-500 block">
                ln P inicial
              </span>
              <span className="numeros-tabulares font-bold text-slate-800">
                {trazaBaumWelch.historialVerosimilitud[0]?.logProbabilidad.toFixed(4)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <span className="font-sans text-[10px] text-slate-500 block">
                ln P final
              </span>
              <span className="numeros-tabulares font-bold text-emerald-800">
                {trazaBaumWelch.historialVerosimilitud[
                  trazaBaumWelch.historialVerosimilitud.length - 1
                ]?.logProbabilidad.toFixed(4)}
              </span>
            </div>
          </div>

          {trazaBaumWelch.iteraciones.length > 0 && (
            <button
              type="button"
              onClick={aplicarParametrosAprendidos}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Aplicar parámetros aprendidos (λ*)</span>
            </button>
          )}
        </div>
      )}

      {trazaActivaDisponible && (
        <button
          type="button"
          onClick={() => establecerMostrarModalTraza(true)}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Ver desarrollo paso a paso</span>
        </button>
      )}
    </aside>
  );
}
