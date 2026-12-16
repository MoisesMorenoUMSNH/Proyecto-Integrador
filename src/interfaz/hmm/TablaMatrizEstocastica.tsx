//autor Cesar Ambris

import { Check, WandSparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EPSILON_SUMA_PROBABILIDAD } from '../../nucleo';

interface PropiedadesTablaMatrizEstocastica {
  readonly titulo: string;
  readonly subtituloCodigo: string;
  readonly etiquetasFilas: readonly string[];
  readonly etiquetasColumnas: readonly string[];
  readonly filas: readonly (readonly number[])[];
  readonly onCambiarCelda: (
    indiceFila: number,
    indiceColumna: number,
    valor: number,
  ) => void;
  readonly onNormalizarFila: (indiceFila: number) => void;
}

function abreviarEncabezados(etiquetas: readonly string[]): string[] {
  const cortas = etiquetas.map((e) => (e.length > 4 ? e.slice(0, 4) : e));
  return cortas.map((c, idx) =>
    cortas.indexOf(c) === cortas.lastIndexOf(c) ? c : etiquetas[idx]!,
  );
}

function formatearValorCeldaVisible(valor: number): string {
  if (!Number.isFinite(valor)) return String(valor);
  if (valor === 0) return '0';
  if (valor > 0 && valor < 0.0005) return '≈0';
  return String(valor);
}

/**
 * Tabla matricial editable compacta con validación de suma unitaria por fila
 * y normalización automática en un clic.
 */
export function TablaMatrizEstocastica({
  titulo,
  subtituloCodigo,
  etiquetasFilas,
  etiquetasColumnas,
  filas,
  onCambiarCelda,
  onNormalizarFila,
}: PropiedadesTablaMatrizEstocastica) {
  const [borrador, setBorrador] = useState<{
    clave: string;
    texto: string;
  } | null>(null);

  const encabezadosCortos = useMemo(
    () => abreviarEncabezados(etiquetasColumnas),
    [etiquetasColumnas],
  );

  const claveCelda = (i: number, j: number) => `${subtituloCodigo}::${i}::${j}`;

  const manejarCambio = (i: number, j: number, valorCrudo: string) => {
    const clave = claveCelda(i, j);
    setBorrador({ clave, texto: valorCrudo });
    const num = Number(valorCrudo.trim());
    if (
      valorCrudo.trim().length > 0 &&
      Number.isFinite(num) &&
      num >= 0 &&
      num <= 1
    ) {
      onCambiarCelda(i, j, num);
    }
  };

  const manejarBlur = (i: number, j: number) => {
    const clave = claveCelda(i, j);
    if (borrador && borrador.clave === clave) {
      const num = Number(borrador.texto.trim());
      if (borrador.texto.trim().length > 0 && Number.isFinite(num)) {
        onCambiarCelda(i, j, Math.max(0, Math.min(1, num)));
      }
      setBorrador(null);
    }
  };

  return (
    <div className="space-y-1">
      <div className="text-xs font-bold text-slate-800">
        {titulo}{' '}
        <code className="font-mono text-blue-700">{subtituloCodigo}</code>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-600">
              <th className="border-r border-slate-200 px-1.5 py-1 font-mono" />
              {etiquetasColumnas.map((col, idx) => (
                <th
                  key={col}
                  title={col}
                  className="px-1 py-1 text-right font-mono whitespace-nowrap"
                >
                  {encabezadosCortos[idx]}
                </th>
              ))}
              <th className="px-1.5 py-1 text-right">Suma</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((fila, idxFila) => {
              let suma = 0;
              let rangoValido = true;
              for (const v of fila) {
                if (!Number.isFinite(v) || v < 0 || v > 1) {
                  rangoValido = false;
                } else {
                  suma += v;
                }
              }
              const valida =
                rangoValido &&
                Math.abs(suma - 1.0) <= EPSILON_SUMA_PROBABILIDAD;
              const etqFila = etiquetasFilas[idxFila] ?? `F${idxFila + 1}`;

              return (
                <tr
                  key={etqFila}
                  className={valida ? 'hover:bg-slate-50/50' : 'bg-red-50/70'}
                >
                  <td className="border-r border-slate-200 bg-slate-50/80 px-1.5 py-1 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                    {etqFila}
                  </td>
                  {fila.map((val, idxCol) => {
                    const clave = claveCelda(idxFila, idxCol);
                    const etqCol =
                      etiquetasColumnas[idxCol] ?? `C${idxCol + 1}`;
                    const texto =
                      borrador && borrador.clave === clave
                        ? borrador.texto
                        : formatearValorCeldaVisible(val);

                    return (
                      <td key={etqCol} className="px-1 py-1 text-right">
                        <input
                          type="text"
                          inputMode="decimal"
                          title={String(val)}
                          aria-label={`${titulo} ${etqFila} hacia ${etqCol}`}
                          value={texto}
                          onFocus={() =>
                            setBorrador({ clave, texto: String(val) })
                          }
                          onChange={(e) =>
                            manejarCambio(idxFila, idxCol, e.target.value)
                          }
                          onBlur={() => manejarBlur(idxFila, idxCol)}
                          className={`numeros-tabulares rounded border border-slate-300 bg-white px-1 py-0.5 text-right font-mono text-[11px] focus:border-blue-600 focus:outline-none ${
                            etiquetasColumnas.length >= 4 ? 'w-10' : 'w-11'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="px-1.5 py-1 text-right whitespace-nowrap">
                    {valida ? (
                      <span
                        aria-label={`${titulo} fila ${etqFila} válida, suma ${suma.toFixed(4)}`}
                        className="numeros-tabulares inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-emerald-700"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>{suma.toFixed(2)}</span>
                      </span>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <span
                          role="alert"
                          aria-label={`${titulo} fila ${etqFila} inválida, suma ${suma.toFixed(4)}`}
                          className="numeros-tabulares font-mono text-[10px] font-bold text-red-700"
                        >
                          {suma.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNormalizarFila(idxFila)}
                          aria-label={`Normalizar ${titulo} fila ${etqFila}`}
                          title="Normalizar fila a 1.0000"
                          className="rounded border border-red-300 bg-white p-0.5 text-red-700 hover:bg-red-50"
                        >
                          <WandSparkles
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
