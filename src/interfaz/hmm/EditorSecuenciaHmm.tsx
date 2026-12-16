// Autor Cesar Ambris

import { Plus, RotateCcw, X } from 'lucide-react';
import { MAX_OBSERVACIONES_HMM } from '../../nucleo';
import { useStoreHmm } from '../store/useStoreHmm';

/**
 * Constructor interactivo de la secuencia observada O = (O_1, ..., O_T)
 * mediante secuencias predefinidas y chips clicables de símbolos.
 */
export function EditorSecuenciaHmm() {
  const modelo = useStoreHmm((s) => s.modelo);
  const observaciones = useStoreHmm((s) => s.observaciones);
  const idSecuenciaActiva = useStoreHmm((s) => s.idSecuenciaPredefinidaActiva);
  const problemasSecuencia = useStoreHmm((s) => s.problemasSecuencia);

  const agregarObservacionFinal = useStoreHmm((s) => s.agregarObservacionFinal);
  const eliminarObservacionEn = useStoreHmm((s) => s.eliminarObservacionEn);
  const establecerSecuenciaObservaciones = useStoreHmm(
    (s) => s.establecerSecuenciaObservaciones,
  );
  const cargarSecuenciaPredefinida = useStoreHmm(
    (s) => s.cargarSecuenciaPredefinida,
  );

  const secuenciasPredefinidas = modelo.secuenciasPredefinidas ?? [];

  return (
    <div className="space-y-2 border-t border-slate-200 pt-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">
          Secuencia <code className="font-mono text-blue-700">O</code>{' '}
          <span className="numeros-tabulares text-[11px] font-normal text-slate-500">
            (T = {observaciones.length})
          </span>
        </span>
        {modelo.simbolos[0] && (
          <button
            type="button"
            onClick={() =>
              establecerSecuenciaObservaciones([modelo.simbolos[0]!.id])
            }
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reiniciar</span>
          </button>
        )}
      </div>

      {secuenciasPredefinidas.length > 0 && (
        <select
          aria-label="Cargar secuencia de prueba del modelo"
          value={idSecuenciaActiva}
          onChange={(e) => {
            if (e.target.value) cargarSecuenciaPredefinida(e.target.value);
          }}
          className="h-7 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-800 focus:outline-none"
        >
          <option value="" disabled>
            Secuencias de ejemplo...
          </option>
          {secuenciasPredefinidas.map((seq) => (
            <option key={seq.id} value={seq.id}>
              {seq.etiqueta}
            </option>
          ))}
        </select>
      )}

      {/* Botones para agregar observaciones */}
      <div className="flex flex-wrap gap-1">
        {modelo.simbolos.map((simbolo) => (
          <button
            key={simbolo.id}
            type="button"
            disabled={observaciones.length >= MAX_OBSERVACIONES_HMM}
            onClick={() => agregarObservacionFinal(simbolo.id)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 hover:border-blue-500 hover:bg-blue-50 disabled:opacity-40"
          >
            <Plus className="h-3 w-3 text-blue-600" aria-hidden="true" />
            <span>{simbolo.id}</span>
          </button>
        ))}
      </div>

      {/* Chips de la secuencia O_1 .. O_T */}
      <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1.5 min-h-[34px]">
        {observaciones.length === 0 ? (
          <span className="text-[11px] text-slate-500 px-1">
            Agrega al menos un símbolo.
          </span>
        ) : (
          observaciones.map((obs, idx) => (
            <span
              key={`${obs}-${idx}`}
              className="numeros-tabulares inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900"
            >
              <span className="text-[10px] text-slate-400">{idx + 1}:</span>
              <span>{obs}</span>
              <button
                type="button"
                onClick={() => eliminarObservacionEn(idx)}
                aria-label={`Quitar observación en t=${idx + 1}`}
                className="text-slate-400 hover:text-red-700"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))
        )}
      </div>

      {problemasSecuencia.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-800 space-y-0.5"
        >
          {problemasSecuencia.map((err, i) => (
            <p key={i}>{err.mensaje}</p>
          ))}
        </div>
      )}
    </div>
  );
}
