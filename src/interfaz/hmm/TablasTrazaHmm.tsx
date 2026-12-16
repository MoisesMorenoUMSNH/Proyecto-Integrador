//Autor Leonardo Soria Raya
import { useState } from 'react';
import {
  formatearNumeroAcademico,
  type ModeloHMM,
  type TrazaBaumWelchHmm,
  type TrazaEvaluacionHmm,
  type TrazaViterbiHmm,
} from '../../nucleo';

export function TablaTrellisForward({
  modelo,
  traza,
}: {
  readonly modelo: ModeloHMM;
  readonly traza: TrazaEvaluacionHmm;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
            <th className="px-2.5 py-1.5 font-mono">t</th>
            <th className="px-2.5 py-1.5 font-mono">O_t</th>
            {modelo.estados.map((e) => (
              <th key={e.id} className="px-2.5 py-1.5 text-right font-mono">
                α_t({e.id})
              </th>
            ))}
            <th className="px-2.5 py-1.5 text-right font-mono">Escala c_t</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {traza.forward.pasos.map((paso) => (
            <tr key={paso.t} className="hover:bg-slate-50/60">
              <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                {paso.t}
              </td>
              <td className="px-2.5 py-1 font-mono text-blue-700 font-semibold">
                {paso.idObservacion}
              </td>
              {paso.celdas.map((c) => (
                <td
                  key={c.idEstado}
                  title={c.textoCalculo}
                  className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900"
                >
                  {formatearNumeroAcademico(c.valor)}
                </td>
              ))}
              <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-600">
                {formatearNumeroAcademico(paso.factorEscala)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablaTrellisBackward({
  modelo,
  traza,
}: {
  readonly modelo: ModeloHMM;
  readonly traza: TrazaEvaluacionHmm;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
            <th className="px-2.5 py-1.5 font-mono">t</th>
            <th className="px-2.5 py-1.5 font-mono">O_t</th>
            {modelo.estados.map((e) => (
              <th key={e.id} className="px-2.5 py-1.5 text-right font-mono">
                β_t({e.id})
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {traza.backward.pasos.map((paso) => (
            <tr key={paso.t} className="hover:bg-slate-50/60">
              <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                {paso.t}
              </td>
              <td className="px-2.5 py-1 font-mono text-slate-700">
                {paso.idObservacion}
              </td>
              {paso.celdas.map((c) => (
                <td
                  key={c.idEstado}
                  title={c.textoCalculo}
                  className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900"
                >
                  {formatearNumeroAcademico(c.valor)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablaTrellisViterbi({
  modelo,
  traza,
}: {
  readonly modelo: ModeloHMM;
  readonly traza: TrazaViterbiHmm;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
            <th className="px-2.5 py-1.5 font-mono">t</th>
            <th className="px-2.5 py-1.5 font-mono">O_t</th>
            {modelo.estados.map((e) => (
              <th key={e.id} className="px-2.5 py-1.5 text-right font-mono">
                {traza.usoLogaritmo ? `ln δ_t(${e.id})` : `δ_t(${e.id})`} / ψ
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {traza.pasos.map((paso, idxT) => {
            const estadoOptimoEnT = traza.secuenciaOptima.ids[idxT];
            return (
              <tr key={paso.t} className="hover:bg-slate-50/60">
                <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                  {paso.t}
                </td>
                <td className="px-2.5 py-1 font-mono font-semibold text-blue-700">
                  {paso.idObservacion}
                </td>
                {paso.celdas.map((c) => {
                  const esOptima =
                    !traza.esSecuenciaImposible &&
                    estadoOptimoEnT === c.idEstado;
                  const valTexto = traza.usoLogaritmo
                    ? Number.isFinite(c.logDelta)
                      ? c.logDelta.toFixed(4)
                      : '−∞'
                    : formatearNumeroAcademico(c.delta);
                  return (
                    <td
                      key={c.idEstado}
                      title={c.textoCalculo}
                      className={`numeros-tabulares px-2.5 py-1 text-right font-mono ${
                        esOptima
                          ? 'bg-emerald-50 font-bold text-emerald-900'
                          : 'text-slate-900'
                      }`}
                    >
                      <span>{valTexto}</span>
                      <span className="ml-1 text-[10px] text-slate-500">
                        ({c.idEstadoPrevio ?? '0'})
                      </span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TablaBacktrackingViterbi({
  traza,
}: {
  readonly traza: TrazaViterbiHmm;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
            <th className="px-2.5 py-1.5 font-mono">t</th>
            <th className="px-2.5 py-1.5 font-mono">O_t</th>
            <th className="px-2.5 py-1.5 font-mono">q*_t</th>
            <th className="px-2.5 py-1.5">Nombre</th>
            <th className="px-2.5 py-1.5 text-right font-mono">δ_t(q*_t)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {traza.pasosBacktracking.map((p) => (
            <tr key={p.t} className="hover:bg-slate-50/60">
              <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                {p.t}
              </td>
              <td className="px-2.5 py-1 font-mono text-slate-700">
                {p.idObservacion}
              </td>
              <td className="px-2.5 py-1 font-mono font-bold text-emerald-800">
                {p.idEstado}
              </td>
              <td className="px-2.5 py-1 text-slate-700">{p.nombreEstado}</td>
              <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900">
                {formatearNumeroAcademico(p.delta)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablaConvergenciaBaumWelch({
  traza,
}: {
  readonly traza: TrazaBaumWelchHmm;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
            <th className="px-2.5 py-1.5 font-mono">Iteración</th>
            <th className="px-2.5 py-1.5 text-right font-mono">P(O | λ)</th>
            <th className="px-2.5 py-1.5 text-right font-mono">ln P(O | λ)</th>
            <th className="px-2.5 py-1.5 text-right font-mono">Δ ln P</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {traza.historialVerosimilitud.map((punto) => (
            <tr key={punto.iteracion} className="hover:bg-slate-50/60">
              <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                {punto.iteracion === 0 ? '0 (Inicial)' : punto.iteracion}
              </td>
              <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900">
                {formatearNumeroAcademico(punto.probabilidad)}
              </td>
              <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900">
                {Number.isFinite(punto.logProbabilidad)
                  ? punto.logProbabilidad.toFixed(6)
                  : '−∞'}
              </td>
              <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-600">
                {punto.deltaLogProbabilidad === null
                  ? '—'
                  : `${punto.deltaLogProbabilidad >= 0 ? '+' : ''}${punto.deltaLogProbabilidad.toExponential(3)}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TablasOcupacionYTransicionesIteracion({
  modelo,
  observaciones,
  gamma,
  xi,
}: {
  readonly modelo: ModeloHMM;
  readonly observaciones: readonly string[];
  readonly gamma: readonly (readonly number[])[];
  readonly xi: readonly (readonly (readonly number[])[])[];
}) {
  const [indiceT, setIndiceT] = useState(0);
  const xiEnT = xi[indiceT];

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-xs font-bold text-slate-800">
          Ocupación esperada <code className="font-mono">γ_t(i)</code>
        </p>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
                <th className="px-2.5 py-1.5 font-mono">t</th>
                <th className="px-2.5 py-1.5 font-mono">O_t</th>
                {modelo.estados.map((e) => (
                  <th key={e.id} className="px-2.5 py-1.5 text-right font-mono">
                    γ_t({e.id})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gamma.map((fila, idxT) => (
                <tr key={idxT}>
                  <td className="numeros-tabulares px-2.5 py-1 font-mono font-bold text-slate-800">
                    {idxT + 1}
                  </td>
                  <td className="px-2.5 py-1 font-mono text-blue-700">
                    {observaciones[idxT]}
                  </td>
                  {fila.map((v, i) => (
                    <td
                      key={modelo.estados[i]?.id ?? i}
                      className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900"
                    >
                      {formatearNumeroAcademico(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {xi.length > 0 && xiEnT && (
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              Transiciones esperadas{' '}
              <code className="font-mono">ξ_t(i, j)</code>
            </span>
            <select
              aria-label="Seleccionar instante t para ξ_t(i,j)"
              value={indiceT}
              onChange={(e) => setIndiceT(Number(e.target.value))}
              className="h-6 rounded-md border border-slate-300 bg-white px-1.5 font-mono text-[11px] text-slate-800"
            >
              {xi.map((_, idx) => (
                <option key={idx} value={idx}>
                  t = {idx + 1} → t = {idx + 2}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
                  <th className="px-2.5 py-1.5 font-mono">i \ j</th>
                  {modelo.estados.map((e) => (
                    <th
                      key={e.id}
                      className="px-2.5 py-1.5 text-right font-mono"
                    >
                      {e.id}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {xiEnT.map((fila, i) => (
                  <tr key={modelo.estados[i]?.id ?? i}>
                    <td className="px-2.5 py-1 font-mono font-bold text-slate-800">
                      {modelo.estados[i]?.id}
                    </td>
                    {fila.map((v, j) => (
                      <td
                        key={modelo.estados[j]?.id ?? j}
                        className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-900"
                      >
                        {formatearNumeroAcademico(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function formatearComparativa(valor: number): string {
  if (valor > 0 && valor < 1e-4) return valor.toExponential(1);
  return formatearNumeroAcademico(valor, 2);
}

export function TablaComparativaParametrosHmm({
  inicial,
  aprendido,
}: {
  readonly inicial: ModeloHMM;
  readonly aprendido: ModeloHMM;
}) {
  return (
    <div className="space-y-3 text-xs">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700">
              <th className="px-2.5 py-1.5 font-mono">Estado</th>
              <th className="px-2.5 py-1.5 text-right font-mono">π⁽⁰⁾</th>
              <th className="px-2.5 py-1.5 text-right font-mono">π*</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inicial.estados.map((e, i) => (
              <tr key={e.id}>
                <td className="px-2.5 py-1 font-mono font-bold text-slate-800">
                  {e.id}
                </td>
                <td className="numeros-tabulares px-2.5 py-1 text-right font-mono text-slate-500">
                  {formatearNumeroAcademico(inicial.pi[i] ?? 0)}
                </td>
                <td className="numeros-tabulares px-2.5 py-1 text-right font-mono font-bold text-emerald-800">
                  {formatearNumeroAcademico(aprendido.pi[i] ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-2">
          <p className="mb-1 font-mono text-[11px] font-bold text-slate-700">
            A⁽⁰⁾ vs. A*
          </p>
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-1 font-mono">i→j</th>
                {inicial.estados.map((e) => (
                  <th key={e.id} className="py-1 text-right font-mono">
                    {e.id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inicial.estados.map((orig, i) => (
                <tr key={orig.id}>
                  <td className="py-1 font-mono font-bold">{orig.id}</td>
                  {inicial.estados.map((dest, j) => (
                    <td
                      key={dest.id}
                      className="numeros-tabulares px-1.5 py-1 text-right font-mono leading-tight"
                    >
                      <span className="block text-[10px] text-slate-400 whitespace-nowrap">
                        {formatearComparativa(inicial.A[i]?.[j] ?? 0)} →
                      </span>
                      <strong className="text-emerald-800 whitespace-nowrap">
                        {formatearComparativa(aprendido.A[i]?.[j] ?? 0)}
                      </strong>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-2">
          <p className="mb-1 font-mono text-[11px] font-bold text-slate-700">
            B⁽⁰⁾ vs. B*
          </p>
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-1 font-mono">i \ O</th>
                {inicial.simbolos.map((s) => (
                  <th key={s.id} className="py-1 text-right font-mono">
                    {s.id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inicial.estados.map((orig, i) => (
                <tr key={orig.id}>
                  <td className="py-1 font-mono font-bold">{orig.id}</td>
                  {inicial.simbolos.map((sym, k) => (
                    <td
                      key={sym.id}
                      className="numeros-tabulares px-1.5 py-1 text-right font-mono leading-tight"
                    >
                      <span className="block text-[10px] text-slate-400 whitespace-nowrap">
                        {formatearComparativa(inicial.B[i]?.[k] ?? 0)} →
                      </span>
                      <strong className="text-emerald-800 whitespace-nowrap">
                        {formatearComparativa(aprendido.B[i]?.[k] ?? 0)}
                      </strong>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
