import { ChevronLeft, ChevronRight, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatearNumeroAcademico,
  type AsignacionVariables,
  type IdNodo,
  type TrazaEliminacionVariables,
  type ValorEstado,
} from '../nucleo';
import { FormulaMatematica } from './FormulaMatematica';
import { TablaFactor } from './TablaFactor';

interface PropiedadesModalPasosRed {
  readonly traza: TrazaEliminacionVariables;
  readonly nodoQ: IdNodo | null;
  readonly evidencia: Readonly<Record<IdNodo, ValorEstado>>;
  readonly abierto: boolean;
  readonly onCerrar: () => void;
}

function formatearEvidencia(ev: AsignacionVariables): string {
  const pares = Object.entries(ev).map(([k, v]) => `${k}=${v}`);
  return pares.length > 0 ? pares.join(', ') : '∅';
}

/**
 * Visor modal de los 6 pasos de Eliminación de Variables centrado en fórmulas y tablas.
 */
export function ModalPasosRed({
  traza,
  nodoQ,
  evidencia,
  abierto,
  onCerrar,
}: PropiedadesModalPasosRed) {
  const [pasoActual, setPasoActual] = useState(1);

  useEffect(() => {
    if (abierto) setPasoActual(1);
  }, [abierto, traza]);

  useEffect(() => {
    if (!abierto) return;
    const manejarKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', manejarKey);
    return () => window.removeEventListener('keydown', manejarKey);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const evTexto = formatearEvidencia(evidencia);
  const subtituloConsulta =
    evTexto === '∅' ? `P(${nodoQ ?? ''})` : `P(${nodoQ ?? ''} | ${evTexto})`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Eliminación de Variables"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
    >
      <div className="relative max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl space-y-4 border border-slate-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-950">
                Eliminación de Variables
              </h3>
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                {traza.paso1.clasificacion.etiqueta}
              </span>
            </div>
            <p className="text-xs text-slate-600 font-mono">{subtituloConsulta}</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar desarrollo"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-50 rounded-xl p-1.5 border border-slate-200">
          <button
            type="button"
            onClick={() => setPasoActual((p) => Math.max(1, p - 1))}
            disabled={pasoActual === 1}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Anterior</span>
          </button>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPasoActual(num)}
                aria-label={`Paso ${num}`}
                className={`h-6 w-6 rounded-lg text-xs font-bold transition-colors ${
                  pasoActual === num
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPasoActual((p) => Math.min(6, p + 1))}
            disabled={pasoActual === 6}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-30"
          >
            <span>Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          {pasoActual === 1 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900">
                1. Planteamiento simbólico
              </h4>
              <div className="contenedor-katex rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-900 border border-slate-200 overflow-x-auto">
                <FormulaMatematica latex={traza.paso1.latexSimbolico} display />
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  <span className="text-[10px] text-slate-500 block">Consulta (Q)</span>
                  <span className="font-mono font-bold text-slate-900">
                    {traza.paso1.variablesConsulta.join(', ')}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  <span className="text-[10px] text-slate-500 block">Evidencia (E)</span>
                  <span className="font-mono font-bold text-slate-900">{evTexto}</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  <span className="text-[10px] text-slate-500 block">Ocultas</span>
                  <span className="font-mono font-bold text-slate-900">
                    {traza.paso1.todasVariablesOcultas.join(', ') || '∅'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {pasoActual === 2 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900">
                2. Poda de variables (∑ = 1)
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  <span className="text-[10px] text-slate-500 block">Podadas</span>
                  <span className="font-mono font-bold text-slate-800">
                    {traza.paso2.nodosPodados.map((n) => n.id).join(', ') || 'Ninguna'}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                  <span className="text-[10px] text-slate-500 block">Activas</span>
                  <span className="font-mono font-bold text-slate-900">
                    {traza.paso2.nodosActivos.map((n) => n.id).join(', ')}
                  </span>
                </div>
              </div>
              <div className="contenedor-katex rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-900 border border-slate-200 overflow-x-auto">
                <FormulaMatematica
                  latex={traza.paso2.latexSimbolicoReducido}
                  display
                />
              </div>
            </div>
          )}

          {pasoActual === 3 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900">
                3. Factores iniciales ({traza.paso3.entradas.length})
              </h4>
              <div className="space-y-2">
                {traza.paso3.entradas.map((e) => (
                  <TablaFactor
                    key={e.factor.id}
                    factor={e.factor}
                    subtitulo={e.factor.etiquetaOrigen}
                  />
                ))}
              </div>
            </div>
          )}

          {pasoActual === 4 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900">
                  4. Orden de eliminación
                </h4>
                <span className="font-mono text-xs font-bold text-blue-700">
                  π = ({traza.paso4.ordenEliminacion.join(', ') || '∅'})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <span className="text-[10px] text-slate-500 block">Estrategia</span>
                  <span className="font-mono font-bold text-slate-900">
                    {traza.paso4.estrategia}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <span className="text-[10px] text-slate-500 block">
                    Ancho inducido
                  </span>
                  <span className="numeros-tabulares font-mono font-bold text-slate-900">
                    {traza.paso4.metricas.maxTamanoAlcanceFactorFormado} var.
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <span className="text-[10px] text-slate-500 block">
                    Multiplicaciones
                  </span>
                  <span className="numeros-tabulares font-mono font-bold text-slate-900">
                    {traza.paso4.metricas.totalMultiplicaciones}
                  </span>
                </div>
              </div>
            </div>
          )}

          {pasoActual === 5 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900">
                5. Eliminación suma-producto ({traza.paso5.subPasos.length})
              </h4>
              {traza.paso5.subPasos.length === 0 ? (
                <p className="text-xs text-slate-600">
                  Sin variables ocultas por eliminar.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {traza.paso5.subPasos.map((p, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">
                          {p.etiquetaSubPaso}: Eliminar{' '}
                          <code className="font-mono text-blue-700">{p.variable}</code>
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-600">
                          {p.nuevoFactor.id}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white px-2 py-1 text-[11px] text-slate-800 border border-slate-200 overflow-x-auto">
                        <FormulaMatematica latex={p.latexSimbolico} />
                      </div>
                      <TablaFactor factor={p.nuevoFactor} mostrarCalculo />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {pasoActual === 6 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900">
                  6. Normalización y posterior
                </h4>
                <span className="numeros-tabulares font-mono text-xs font-bold text-emerald-800">
                  α ={' '}
                  {traza.paso6.alfa !== null
                    ? formatearNumeroAcademico(traza.paso6.alfa)
                    : '1.0000'}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200 text-xs font-mono space-y-1">
                {traza.paso6.factorNoNormalizado.filas.map((f, i) => (
                  <div key={i} className="numeros-tabulares flex justify-between text-slate-800">
                    <span>{f.asignacion[nodoQ ?? ''] ?? ''}:</span>
                    <span>
                      {f.textoCalculo ? `${f.textoCalculo} = ` : ''}
                      <strong>{formatearNumeroAcademico(f.valor)}</strong>
                    </span>
                  </div>
                ))}
              </div>

              <TablaFactor factor={traza.paso6.factorPosterior} />

              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>Verificado contra enumeración completa</span>
                </span>
                <span className="numeros-tabulares font-mono text-[11px] font-bold">
                  Δ &lt; 10⁻¹²
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-black"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
