//Autor Cesar Ambris

import {
  formatearNumeroAcademico,
  formatearReporteHmmMarkdown,
  type EjecucionReporteHmm,
} from '../../nucleo';
import { EncabezadoReporte } from '../EncabezadoReporte';
import { FormulaMatematica } from '../FormulaMatematica';
import { descargarArchivo } from '../descargarArchivo';
import { useStoreHmm } from '../store/useStoreHmm';
import { useStoreSesion } from '../store/useStoreSesion';
import {
  TablaBacktrackingViterbi,
  TablaComparativaParametrosHmm,
  TablaConvergenciaBaumWelch,
  TablaTrellisBackward,
  TablaTrellisForward,
  TablaTrellisViterbi,
} from './TablasTrazaHmm';

/**
 * Vista imprimible en A4 y exportable a Markdown para Modelos Ocultos de Markov.
 */
export function VistaReporteHmm() {
  const decisionActual = useStoreSesion((s) => s.decisionActual);
  const modelo = useStoreHmm((s) => s.modelo);
  const observaciones = useStoreHmm((s) => s.observaciones);
  const trazaEvaluacion = useStoreHmm((s) => s.trazaEvaluacion);
  const trazaViterbi = useStoreHmm((s) => s.trazaViterbi);
  const trazaBaumWelch = useStoreHmm((s) => s.trazaBaumWelch);
  const establecerMostrarVistaReporte = useStoreHmm(
    (s) => s.establecerMostrarVistaReporte,
  );

  const ejecucionActiva: EjecucionReporteHmm | undefined =
    decisionActual.tipoProblema === 'evaluacion-hmm' && trazaEvaluacion
      ? { tipo: 'evaluacion', traza: trazaEvaluacion }
      : decisionActual.tipoProblema === 'decodificacion-hmm' && trazaViterbi
        ? { tipo: 'decodificacion', traza: trazaViterbi }
        : decisionActual.tipoProblema === 'aprendizaje-hmm' && trazaBaumWelch
          ? { tipo: 'aprendizaje', traza: trazaBaumWelch }
          : undefined;

  const manejarExportarMd = () => {
    const md = formatearReporteHmmMarkdown(modelo, ejecucionActiva);
    const nombre = `reporte-hmm-${modelo.metadatos.id || 'modelo'}.md`;
    descargarArchivo(md, nombre, 'text/markdown;charset=utf-8');
  };

  return (
    <article
      aria-label="Reporte imprimible de Modelo Oculto de Markov"
      className="mx-auto max-w-4xl p-6 space-y-5 bg-white min-h-screen text-slate-900"
    >
      <EncabezadoReporte
        titulo={modelo.metadatos.titulo}
        subtitulo={`Modelo Oculto de Markov · ${decisionActual.nombreAlgoritmo} · N=${modelo.estados.length}, M=${modelo.simbolos.length}, T=${observaciones.length}`}
        onVolver={() => establecerMostrarVistaReporte(false)}
        onDescargarMd={manejarExportarMd}
      />

      <section className="space-y-3 evitar-corte-impresion">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
          1. Parámetros <span className="normal-case">λ = (A, B, π)</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start text-xs">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  <th className="px-2.5 py-1.5 font-mono">Estado</th>
                  <th className="px-2.5 py-1.5">Nombre</th>
                  <th className="px-2.5 py-1.5 text-right font-mono">π_i</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modelo.estados.map((e, i) => (
                  <tr key={e.id}>
                    <td className="px-2.5 py-1 font-mono font-bold">{e.id}</td>
                    <td className="px-2.5 py-1">{e.nombre}</td>
                    <td className="numeros-tabulares px-2.5 py-1 text-right font-mono">
                      {formatearNumeroAcademico(modelo.pi[i] ?? 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  <th className="px-2.5 py-1.5 font-mono">Símbolo</th>
                  <th className="px-2.5 py-1.5">Nombre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modelo.simbolos.map((s) => (
                  <tr key={s.id}>
                    <td className="px-2.5 py-1 font-mono font-bold">{s.id}</td>
                    <td className="px-2.5 py-1">{s.nombre}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start text-xs">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <p className="bg-slate-50 px-2.5 py-1 font-mono font-bold border-b border-slate-200 text-slate-800">
              Matriz de transición A
            </p>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                  <th className="px-2 py-1 font-mono">i \ j</th>
                  {modelo.estados.map((e) => (
                    <th key={e.id} className="px-2 py-1 text-right font-mono">
                      {e.id}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modelo.estados.map((orig, i) => (
                  <tr key={orig.id}>
                    <td className="px-2 py-1 font-mono font-bold">{orig.id}</td>
                    {modelo.A[i]?.map((val, j) => (
                      <td
                        key={modelo.estados[j]?.id ?? j}
                        className="numeros-tabulares px-2 py-1 text-right font-mono"
                      >
                        {formatearNumeroAcademico(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <p className="bg-slate-50 px-2.5 py-1 font-mono font-bold border-b border-slate-200 text-slate-800">
              Matriz de emisión B
            </p>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                  <th className="px-2 py-1 font-mono">i \ O</th>
                  {modelo.simbolos.map((s) => (
                    <th key={s.id} className="px-2 py-1 text-right font-mono">
                      {s.id}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modelo.estados.map((orig, i) => (
                  <tr key={orig.id}>
                    <td className="px-2 py-1 font-mono font-bold">{orig.id}</td>
                    {modelo.B[i]?.map((val, k) => (
                      <td
                        key={modelo.simbolos[k]?.id ?? k}
                        className="numeros-tabulares px-2 py-1 text-right font-mono"
                      >
                        {formatearNumeroAcademico(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="space-y-2 evitar-corte-impresion">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
          2. Problema y Secuencia
        </h2>
        <div className="rounded-lg border border-slate-200 p-3 text-xs space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <span className="text-[10px] text-slate-500 block">Problema</span>
              <span className="font-semibold text-slate-900">
                {decisionActual.tituloProblema}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">Algoritmo</span>
              <span className="font-semibold text-blue-800">
                {decisionActual.nombreAlgoritmo}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 block">
                Secuencia O (T = {observaciones.length})
              </span>
              <span className="font-mono font-bold text-slate-900">
                [{observaciones.join(', ')}]
              </span>
            </div>
          </div>
          <div className="contenedor-katex rounded bg-slate-50 px-2 py-1 border border-slate-200 overflow-x-auto">
            <FormulaMatematica
              latex={decisionActual.formulaObjetivoLatex}
              display
            />
          </div>
        </div>
      </section>

      {ejecucionActiva?.tipo === 'evaluacion' && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            3. Resultados Forward y Backward
          </h2>
          <TablaTrellisForward
            modelo={modelo}
            traza={ejecucionActiva.traza}
          />
          <TablaTrellisBackward
            modelo={modelo}
            traza={ejecucionActiva.traza}
          />
          <div className="evitar-corte-impresion numeros-tabulares rounded-lg border border-emerald-300 bg-emerald-50/60 p-3 text-xs font-mono space-y-1">
            <p className="font-bold text-emerald-950">
              P(O | λ) = {formatearNumeroAcademico(ejecucionActiva.traza.probabilidad)}
            </p>
            <p>
              ln P(O | λ) ={' '}
              {Number.isFinite(ejecucionActiva.traza.logProbabilidad)
                ? ejecucionActiva.traza.logProbabilidad.toFixed(6)
                : '−∞'}
            </p>
          </div>
        </section>
      )}

      {ejecucionActiva?.tipo === 'decodificacion' && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            3. Resultados Viterbi
          </h2>
          <TablaTrellisViterbi
            modelo={modelo}
            traza={ejecucionActiva.traza}
          />
          <TablaBacktrackingViterbi traza={ejecucionActiva.traza} />
          <div className="evitar-corte-impresion numeros-tabulares rounded-lg border border-emerald-300 bg-emerald-50/60 p-3 text-xs font-mono space-y-1">
            <p className="font-bold text-emerald-950">
              Q* = ({ejecucionActiva.traza.secuenciaOptima.ids.join(' → ')})
            </p>
            <p>
              P(Q*, O | λ) ={' '}
              {formatearNumeroAcademico(ejecucionActiva.traza.probabilidadOptima)} | P(Q* | O, λ) ={' '}
              {(ejecucionActiva.traza.probabilidadCondicionalOptima * 100).toFixed(2)}%
            </p>
          </div>
        </section>
      )}

      {ejecucionActiva?.tipo === 'aprendizaje' && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            3. Convergencia y Parámetros Aprendidos
          </h2>
          <TablaConvergenciaBaumWelch traza={ejecucionActiva.traza} />
          <TablaComparativaParametrosHmm
            inicial={ejecucionActiva.traza.modeloInicial}
            aprendido={ejecucionActiva.traza.modeloAprendido}
          />
          <div className="evitar-corte-impresion rounded-lg border border-emerald-300 bg-emerald-50/60 px-3 py-2 text-xs font-semibold text-emerald-950">
            Iteraciones: {ejecucionActiva.traza.iteraciones.length} · Parada:{' '}
            {ejecucionActiva.traza.motivoParada} · Monotonicidad:{' '}
            {ejecucionActiva.traza.esMonotona ? 'Verificada' : 'No'}
          </div>
        </section>
      )}
    </article>
  );
}
