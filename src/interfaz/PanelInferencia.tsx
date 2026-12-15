//panel interferencia autor Leonardo Soria Raya
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import {
  MIN_NODOS_RED,
  formatearNumeroAcademico,
  type EstrategiaEliminacion,
} from '../nucleo';
import { ModalPasosRed } from './ModalPasosRed';
import { useStoreRed } from './store/useStoreRed';

/**
 * Panel derecho compacto de inferencia en Red Bayesiana.
 */
export function PanelInferencia() {
  const red = useStoreRed((s) => s.red);
  const variablesConsulta = useStoreRed((s) => s.variablesConsulta);
  const evidencia = useStoreRed((s) => s.evidencia);
  const estrategia = useStoreRed((s) => s.estrategiaEliminacion);
  const idConsultaPredefinida = useStoreRed(
    (s) => s.idConsultaPredefinidaSeleccionada,
  );
  const traza = useStoreRed((s) => s.trazaActiva);
  const problemasValidacion = useStoreRed((s) => s.problemasValidacion);

  const establecerRol = useStoreRed((s) => s.establecerRolVariableConsulta);
  const cargarConsultaPredefinida = useStoreRed((s) => s.cargarConsultaPredefinida);
  const establecerEstrategia = useStoreRed(
    (s) => s.establecerEstrategiaEliminacion,
  );
  const ejecutarInferencia = useStoreRed((s) => s.ejecutarInferenciaActual);
  const limpiarConsulta = useStoreRed((s) => s.limpiarConsultaYEvidencia);

  const [mostrarModal, setMostrarModal] = useState(false);

  const consultasPredefinidas = red.consultasPredefinidas ?? [];
  const nodoQ = variablesConsulta[0] ?? null;

  const noPuedeCalcular =
    red.nodos.length < MIN_NODOS_RED ||
    problemasValidacion.length > 0 ||
    variablesConsulta.length === 0;

  return (
    <aside
      aria-label="Consulta y derivación de inferencia"
      className="flex h-full flex-col overflow-y-auto bg-white p-3.5 space-y-3.5 border-l border-slate-200"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <h2 className="text-xs font-bold text-slate-950">
          Eliminación de Variables
        </h2>
        {consultasPredefinidas.length > 0 && (
          <select
            aria-label="Consultas de prueba incluidas"
            value={idConsultaPredefinida}
            onChange={(e) => cargarConsultaPredefinida(e.target.value)}
            className="h-6 max-w-[155px] truncate rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-medium text-slate-800 focus:outline-none"
          >
            <option value="" disabled>
              Consultas...
            </option>
            {consultasPredefinidas.map((cp) => (
              <option key={cp.id} value={cp.id}>
                {cp.etiqueta}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-700 block">
          Consulta <code className="font-mono text-blue-700">(Q)</code>
        </span>
        <div className="flex flex-wrap gap-1">
          {red.nodos.map((n) => {
            const esQ = variablesConsulta.includes(n.id);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => establecerRol(n.id, esQ ? 'oculta' : 'consulta')}
                className={`rounded-lg px-2 py-0.5 font-mono text-xs font-bold transition-colors ${
                  esQ
                    ? 'border border-blue-600 bg-blue-600 text-white'
                    : 'border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {n.id}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-700">
            Evidencia <code className="font-mono text-emerald-700">(E)</code>
          </span>
          {Object.keys(evidencia).length > 0 && (
            <button
              type="button"
              onClick={limpiarConsulta}
              className="text-[10px] font-semibold text-slate-400 hover:text-slate-700"
            >
              Limpiar
            </button>
          )}
        </div>
        <div className="space-y-1">
          {red.nodos
            .filter((n) => !variablesConsulta.includes(n.id))
            .map((n) => {
              const tieneEv = n.id in evidencia;
              const valorActual = evidencia[n.id];
              return (
                <div
                  key={n.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1 text-xs border border-slate-200"
                >
                  <span className="font-mono font-bold text-slate-800">
                    {n.id}
                  </span>
                  <select
                    aria-label={`Evidencia de ${n.id}`}
                    value={tieneEv ? valorActual : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        establecerRol(n.id, 'oculta');
                      } else {
                        establecerRol(n.id, 'evidencia', val);
                      }
                    }}
                    className={`h-6 rounded-md border px-1.5 font-mono text-[11px] focus:outline-none ${
                      tieneEv
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
                        : 'border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    <option value="">Oculta</option>
                    {n.estados.map((est) => (
                      <option key={est} value={est}>
                        {est}
                        {n.etiquetasEstados?.[est]
                          ? ` (${n.etiquetasEstados[est]})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="selector-orden-eliminacion"
          className="text-[11px] font-bold text-slate-700 block"
        >
          Orden de eliminación
        </label>
        <select
          id="selector-orden-eliminacion"
          value={estrategia}
          onChange={(e) =>
            establecerEstrategia(e.target.value as EstrategiaEliminacion)
          }
          className="w-full h-7 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 focus:outline-none"
        >
          <option value="minimo-relleno">Min-Fill</option>
          <option value="minimo-grado">Min-Degree</option>
          <option value="practico-clase">Práctico de clase</option>
          <option value="manual">Manual</option>
        </select>
      </div>

      <button
        type="button"
        onClick={ejecutarInferencia}
        disabled={noPuedeCalcular}
        className="w-full h-9 rounded-lg bg-blue-600 text-white font-semibold text-xs hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
      >
        Calcular P(Q | E)
      </button>

      {noPuedeCalcular && red.nodos.length < MIN_NODOS_RED && (
        <p className="text-[11px] text-amber-700 text-center">
          Se requieren al menos {MIN_NODOS_RED} nodos.
        </p>
      )}

      {traza && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-slate-900 truncate">
              P({nodoQ}
              {Object.keys(evidencia).length > 0
                ? ` | ${Object.entries(evidencia)
                    .map(([k, v]) => `${k}=${v}`)
                    .join(', ')}`
                : ''}
              )
            </span>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 shrink-0">
              {traza.paso1.clasificacion.etiqueta}
            </span>
          </div>

          <div className="space-y-1.5">
            {Object.entries(traza.paso6.posteriorPorEstado).map(([est, prob]) => {
              const pct = Math.max(0, Math.min(100, prob * 100));
              return (
                <div
                  key={est}
                  className="rounded-lg border border-slate-200 bg-white p-2 text-xs"
                >
                  <div className="numeros-tabulares flex items-center justify-between font-mono font-bold text-slate-900 mb-1">
                    <span>
                      {nodoQ} = {est}
                    </span>
                    <span className="text-blue-700">
                      {formatearNumeroAcademico(prob)} ({pct.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMostrarModal(true)}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Ver desarrollo paso a paso</span>
          </button>
        </div>
      )}

      {traza && (
        <ModalPasosRed
          traza={traza}
          nodoQ={nodoQ}
          evidencia={evidencia}
          abierto={mostrarModal}
          onCerrar={() => setMostrarModal(false)}
        />
      )}
    </aside>
  );
}
