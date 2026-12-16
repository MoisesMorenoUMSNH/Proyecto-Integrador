//Autor Leonardo Soria Raya
import { Check, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatearNumeroAcademico } from '../../nucleo';
import { FormulaMatematica } from '../FormulaMatematica';
import { useStoreHmm } from '../store/useStoreHmm';
import { useStoreSesion } from '../store/useStoreSesion';
import {
  TablaBacktrackingViterbi,
  TablaComparativaParametrosHmm,
  TablaConvergenciaBaumWelch,
  TablaTrellisBackward,
  TablaTrellisForward,
  TablaTrellisViterbi,
  TablasOcupacionYTransicionesIteracion,
} from './TablasTrazaHmm';

/**
 * Visor modal paso a paso para Forward/Backward, Viterbi y Baum-Welch.
 */
export function ModalTrazaHmm() {
  const decisionActual = useStoreSesion((s) => s.decisionActual);
  const mostrar = useStoreHmm((s) => s.mostrarModalTraza);
  const modelo = useStoreHmm((s) => s.modelo);
  const observacionesStore = useStoreHmm((s) => s.observaciones);
  const trazaEvaluacion = useStoreHmm((s) => s.trazaEvaluacion);
  const trazaViterbi = useStoreHmm((s) => s.trazaViterbi);
  const trazaBaumWelch = useStoreHmm((s) => s.trazaBaumWelch);

  const cerrar = () => useStoreHmm.getState().establecerMostrarModalTraza(false);
  const aplicarAprendidos = useStoreHmm((s) => s.aplicarParametrosAprendidos);

  const [pestana, setPestana] = useState<1 | 2 | 3>(1);
  const [iterSeleccionada, setIterSeleccionada] = useState(0);

  useEffect(() => {
    setPestana(1);
    setIterSeleccionada(0);
  }, [decisionActual.tipoProblema, mostrar]);

  useEffect(() => {
    if (!mostrar) return;
    const manejarKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    window.addEventListener('keydown', manejarKey);
    return () => window.removeEventListener('keydown', manejarKey);
  }, [mostrar]);

  if (!mostrar) return null;

  const tipo = decisionActual.tipoProblema;
  const etiquetasPestanas =
    tipo === 'evaluacion-hmm'
      ? ['1. Forward α_t', '2. Cálculos', '3. Backward β_t']
      : tipo === 'decodificacion-hmm'
        ? ['1. Trellis δ_t / ψ_t', '2. Candidatos', '3. Backtracking']
        : ['1. Convergencia', '2. Iteración E/M', '3. λ⁽⁰⁾ vs. λ*'];

  const obsActivas =
    tipo === 'evaluacion-hmm' && trazaEvaluacion
      ? trazaEvaluacion.forward.observaciones
      : tipo === 'decodificacion-hmm' && trazaViterbi
        ? trazaViterbi.observaciones
        : tipo === 'aprendizaje-hmm' && trazaBaumWelch
          ? trazaBaumWelch.observaciones
          : observacionesStore;

  const iterActual =
    trazaBaumWelch?.iteraciones[
      Math.min(
        iterSeleccionada,
        Math.max(0, (trazaBaumWelch?.iteraciones.length ?? 1) - 1),
      )
    ] ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Desarrollo paso a paso de ${decisionActual.nombreAlgoritmo}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
    >
      <div className="relative max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4 border border-slate-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-sm font-bold text-slate-950">
              {decisionActual.nombreAlgoritmo}
            </h3>
            <p className="numeros-tabulares truncate font-mono text-xs text-slate-500">
              O = [{obsActivas.join(', ')}] (T = {obsActivas.length})
            </p>
          </div>
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar visor paso a paso"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1.5">
          {etiquetasPestanas.map((texto, idx) => {
            const num = (idx + 1) as 1 | 2 | 3;
            return (
              <button
                key={texto}
                type="button"
                onClick={() => setPestana(num)}
                className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  pestana === num
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {texto}
              </button>
            );
          })}
        </div>

        {tipo === 'evaluacion-hmm' && trazaEvaluacion && (
          <div className="space-y-3">
            {pestana === 1 && (
              <>
                <TablaTrellisForward modelo={modelo} traza={trazaEvaluacion} />
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
                  <span className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>
                      P(O | λ) = {formatearNumeroAcademico(trazaEvaluacion.probabilidad)}
                    </span>
                  </span>
                  {trazaEvaluacion.verificacion.verdadFundamental && (
                    <span className="numeros-tabulares font-mono text-[11px]">
                      Enum ({trazaEvaluacion.verificacion.verdadFundamental.rutasEnumeradas}): Δ ={' '}
                      {trazaEvaluacion.verificacion.verdadFundamental.diferenciaAbsoluta.toExponential(2)}
                    </span>
                  )}
                </div>
              </>
            )}

            {pestana === 2 && (
              <div className="space-y-2.5">
                {trazaEvaluacion.forward.pasos.map((paso) => (
                  <div
                    key={paso.t}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span>
                        t = {paso.t} · O_{paso.t} = {paso.idObservacion}
                      </span>
                      <span className="numeros-tabulares font-mono text-slate-600">
                        ∑ α_{paso.t} = {formatearNumeroAcademico(paso.sumaDirecta)}
                      </span>
                    </div>
                    <div className="contenedor-katex rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs overflow-x-auto">
                      <FormulaMatematica latex={paso.latexPaso} />
                    </div>
                    <div className="space-y-1 text-[11px] font-mono">
                      {paso.celdas.map((c) => (
                        <div
                          key={c.idEstado}
                          className="numeros-tabulares flex flex-wrap justify-between gap-2 rounded bg-white px-2 py-1 border border-slate-100"
                        >
                          <span className="font-bold text-slate-800">
                            α_{paso.t}({c.idEstado}):
                          </span>
                          <span className="text-slate-700">{c.textoCalculo}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {pestana === 3 && (
              <div className="space-y-2.5">
                <TablaTrellisBackward modelo={modelo} traza={trazaEvaluacion} />
                <div className="numeros-tabulares flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
                  <span>
                    P_Backward(O | λ) ={' '}
                    <strong>
                      {formatearNumeroAcademico(trazaEvaluacion.backward.probabilidad)}
                    </strong>
                  </span>
                  <span className="text-slate-600">
                    |Forward − Backward| ={' '}
                    {trazaEvaluacion.verificacion.diferenciaForwardBackward.toExponential(2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {tipo === 'decodificacion-hmm' && trazaViterbi && (
          <div className="space-y-3">
            {pestana === 1 && (
              <TablaTrellisViterbi modelo={modelo} traza={trazaViterbi} />
            )}

            {pestana === 2 && (
              <div className="space-y-2.5">
                {trazaViterbi.pasos.map((paso) => (
                  <div
                    key={paso.t}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="text-xs font-bold text-slate-900">
                      t = {paso.t} · O_{paso.t} = {paso.idObservacion}
                    </div>
                    <div className="contenedor-katex rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs overflow-x-auto">
                      <FormulaMatematica latex={paso.latexPaso} />
                    </div>
                    <div className="space-y-1 text-[11px] font-mono">
                      {paso.celdas.map((c) => (
                        <div
                          key={c.idEstado}
                          className="numeros-tabulares flex flex-wrap justify-between gap-2 rounded bg-white px-2 py-1 border border-slate-100"
                        >
                          <span className="font-bold text-slate-800">
                            δ_{paso.t}({c.idEstado}):
                          </span>
                          <span className="text-slate-700">{c.textoCalculo}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {pestana === 3 && (
              <div className="space-y-2.5">
                <TablaBacktrackingViterbi traza={trazaViterbi} />
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-xs font-bold text-emerald-900">
                  Q* = ({trazaViterbi.secuenciaOptima.ids.join(' → ')})
                </div>
              </div>
            )}
          </div>
        )}

        {tipo === 'aprendizaje-hmm' && trazaBaumWelch && (
          <div className="space-y-3">
            {pestana === 1 && (
              <TablaConvergenciaBaumWelch traza={trazaBaumWelch} />
            )}

            {pestana === 2 && (
              <div className="space-y-3">
                {trazaBaumWelch.iteraciones.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    P(O | λ⁽⁰⁾) = 0; sin iteraciones.
                  </p>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                      <label
                        htmlFor="selector-iter-bw"
                        className="text-xs font-bold text-slate-800"
                      >
                        Iteración
                      </label>
                      <select
                        id="selector-iter-bw"
                        value={iterSeleccionada}
                        onChange={(e) =>
                          setIterSeleccionada(Number(e.target.value))
                        }
                        className="h-7 rounded-lg border border-slate-300 bg-white px-2 font-mono text-xs text-slate-900"
                      >
                        {trazaBaumWelch.iteraciones.map((it, idx) => (
                          <option key={it.iteracion} value={idx}>
                            #{it.iteracion} (ln P ={' '}
                            {it.logProbabilidadNueva.toFixed(4)})
                          </option>
                        ))}
                      </select>
                    </div>

                    {iterActual && (
                      <>
                        <div className="contenedor-katex rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs overflow-x-auto">
                          <FormulaMatematica latex={iterActual.latexPaso} />
                        </div>
                        <TablasOcupacionYTransicionesIteracion
                          modelo={iterActual.modeloPrevio}
                          observaciones={trazaBaumWelch.observaciones}
                          gamma={iterActual.gamma}
                          xi={iterActual.xi}
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {pestana === 3 && (
              <div className="space-y-3">
                <TablaComparativaParametrosHmm
                  inicial={trazaBaumWelch.modeloInicial}
                  aprendido={trazaBaumWelch.modeloAprendido}
                />
                {trazaBaumWelch.iteraciones.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      aplicarAprendidos();
                      cerrar();
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Aplicar parámetros aprendidos (λ*)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={cerrar}
            className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-black"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
