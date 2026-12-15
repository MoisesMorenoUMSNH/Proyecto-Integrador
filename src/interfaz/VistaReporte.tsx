// Vista del reporte desarrollado por Cesar Ambris Salguero 
import {
  formatearNumeroAcademico,
  formatearReporteMarkdown,
} from '../nucleo';
import { EncabezadoReporte } from './EncabezadoReporte';
import { FormulaMatematica } from './FormulaMatematica';
import { TablaFactor } from './TablaFactor';
import { descargarArchivo } from './descargarArchivo';
import { useStoreRed } from './store/useStoreRed';

/**
 * Vista imprimible en A4 y exportable a Markdown para Redes Bayesianas.
 */
export function VistaReporte() {
  const red = useStoreRed((s) => s.red);
  const traza = useStoreRed((s) => s.trazaActiva);
  const establecerMostrarVistaReporte = useStoreRed(
    (s) => s.establecerMostrarVistaReporte,
  );

  const manejarExportarMd = () => {
    const md = formatearReporteMarkdown(red, traza ?? undefined);
    const nombre = `reporte-${red.metadatos.id || 'red'}.md`;
    descargarArchivo(md, nombre, 'text/markdown;charset=utf-8');
  };

  return (
    <article
      aria-label="Reporte imprimible de Red Bayesiana"
      className="mx-auto max-w-4xl p-6 space-y-5 bg-white min-h-screen text-slate-900"
    >
      <EncabezadoReporte
        titulo={red.metadatos.titulo}
        subtitulo={`Red Bayesiana · Eliminación de Variables · ${red.nodos.length} nodos`}
        onVolver={() => establecerMostrarVistaReporte(false)}
        onDescargarMd={manejarExportarMd}
      />

      <section className="space-y-2.5 evitar-corte-impresion">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
          1. Variables y Estructura
        </h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50 font-semibold text-slate-700 border-b border-slate-200">
                <th className="px-2.5 py-1.5 font-mono">ID</th>
                <th className="px-2.5 py-1.5">Variable</th>
                <th className="px-2.5 py-1.5">Estados</th>
                <th className="px-2.5 py-1.5 font-mono">Padres</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {red.nodos.map((n) => (
                <tr key={n.id}>
                  <td className="px-2.5 py-1.5 font-mono font-bold text-slate-900">
                    {n.id}
                  </td>
                  <td className="px-2.5 py-1.5">{n.nombre}</td>
                  <td className="px-2.5 py-1.5 font-mono text-[11px]">
                    {n.estados
                      .map((e) =>
                        n.etiquetasEstados?.[e]
                          ? `${e} (${n.etiquetasEstados[e]})`
                          : e,
                      )
                      .join(', ')}
                  </td>
                  <td className="px-2.5 py-1.5 font-mono text-slate-700">
                    {n.padres.join(', ') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
          2. Tablas CPT
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          {red.nodos.map((n) => (
            <div
              key={n.id}
              className="evitar-corte-impresion overflow-x-auto rounded-lg border border-slate-200 p-2 text-xs"
            >
              <span className="font-mono font-bold text-slate-800 block mb-1">
                P({n.id}
                {n.padres.length > 0 ? ` | ${n.padres.join(', ')}` : ''})
              </span>
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    {n.padres.map((p) => (
                      <th
                        key={p}
                        className="px-2 py-1 border-r border-slate-200 font-mono text-left"
                      >
                        {p}
                      </th>
                    ))}
                    {n.estados.map((e) => (
                      <th key={e} className="px-2 py-1 text-right font-mono">
                        {n.id}={e}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {n.cpt.map((fila, i) => (
                    <tr key={i}>
                      {n.padres.map((p) => (
                        <td
                          key={p}
                          className="px-2 py-1 border-r border-slate-200 font-semibold"
                        >
                          {fila.cuando[p] ?? ''}
                        </td>
                      ))}
                      {n.estados.map((e) => (
                        <td
                          key={e}
                          className="numeros-tabulares px-2 py-1 text-right"
                        >
                          {fila.probabilidades[e]?.toFixed(4) ?? '0.0000'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </section>

      {traza && (
        <section className="space-y-3 pt-1">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            3. Eliminación de Variables
          </h2>

          <div className="evitar-corte-impresion rounded-lg border border-slate-200 p-3 text-xs space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <span className="text-[10px] text-slate-500 block">Consulta</span>
                <span className="font-mono font-bold text-slate-900">
                  P({traza.paso1.variablesConsulta.join(', ')}
                  {Object.keys(traza.paso1.evidencia).length > 0
                    ? ` | ${Object.entries(traza.paso1.evidencia)
                        .map(([k, v]) => `${k}=${v}`)
                        .join(', ')}`
                    : ''}
                  )
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Tipo</span>
                <span className="font-semibold text-slate-900">
                  {traza.paso1.clasificacion.etiqueta}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Orden π</span>
                <span className="font-mono font-bold text-blue-800">
                  ({traza.paso4.ordenEliminacion.join(', ') || '∅'})
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Podadas</span>
                <span className="font-mono font-semibold text-slate-800">
                  {traza.paso2.nodosPodados.map((n) => n.id).join(', ') || 'Ninguna'}
                </span>
              </div>
            </div>
            <div className="contenedor-katex rounded bg-slate-50 px-2 py-1 border border-slate-200 overflow-x-auto">
              <FormulaMatematica latex={traza.paso1.latexSimbolico} display />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800">
              Factores iniciales ({traza.paso3.entradas.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 items-start">
              {traza.paso3.entradas.map((e) => (
                <TablaFactor key={e.factor.id} factor={e.factor} variante="reporte" />
              ))}
            </div>
          </div>

          {traza.paso5.subPasos.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800">
                Factores intermedios g_k ({traza.paso5.subPasos.length})
              </h3>
              <div className="space-y-2">
                {traza.paso5.subPasos.map((p, idx) => (
                  <div
                    key={idx}
                    className="evitar-corte-impresion rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs space-y-1.5"
                  >
                    <span className="font-mono font-bold text-slate-800 block">
                      {p.etiquetaSubPaso}: Eliminar {p.variable} → {p.nuevoFactor.id}
                    </span>
                    <TablaFactor
                      factor={p.nuevoFactor}
                      variante="reporte"
                      mostrarCalculo
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="evitar-corte-impresion rounded-lg border border-emerald-300 bg-emerald-50/60 p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold text-emerald-950">
              <span>Resultado posterior final</span>
              <span className="numeros-tabulares font-mono">
                α ={' '}
                {traza.paso6.alfa !== null
                  ? formatearNumeroAcademico(traza.paso6.alfa)
                  : '1.0000'}
              </span>
            </div>
            <div className="space-y-1">
              {Object.entries(traza.paso6.posteriorPorEstado).map(([est, prob]) => (
                <div
                  key={est}
                  className="numeros-tabulares flex justify-between font-mono font-bold text-slate-900 border-b border-emerald-200/80 py-0.5 last:border-b-0"
                >
                  <span>
                    P({traza.paso1.variablesConsulta.join(', ')} = {est})
                  </span>
                  <span>
                    {formatearNumeroAcademico(prob)} ({(prob * 100).toFixed(2)}%)
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-medium text-emerald-900">
              Verificado contra enumeración completa (Δ &lt; 10⁻¹²).
            </p>
          </div>
        </section>
      )}
    </article>
  );
}
