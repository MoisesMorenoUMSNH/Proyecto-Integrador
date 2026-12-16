//autor Cesar Ambris Salguero 

import {
  Activity,
  FileUp,
  Network,
  Route,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, type ChangeEvent } from 'react';
import {
  CATALOGO_PROBLEMAS_PROBABILISTAS,
  type TipoProblemaProbabilista,
} from '../nucleo';
import { importarArchivoModeloJson } from './importarDocumento';
import { useStoreHmm } from './store/useStoreHmm';
import { useStoreSesion } from './store/useStoreSesion';

function iconoPorProblema(tipo: TipoProblemaProbabilista) {
  switch (tipo) {
    case 'inferencia-red-bayesiana':
      return Network;
    case 'evaluacion-hmm':
      return Activity;
    case 'decodificacion-hmm':
      return Route;
    case 'aprendizaje-hmm':
      return Sparkles;
  }
}

/**
 * Selector inicial limpio con los 4 problemas del proyecto y el algoritmo
 * asignado automáticamente para cada uno.
 */
export function SelectorProblemaModal() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mostrar = useStoreSesion((s) => s.mostrarSelectorProblema);
  const tipoActivo = useStoreSesion((s) => s.tipoProblema);
  const seleccionarTipoProblema = useStoreSesion(
    (s) => s.seleccionarTipoProblema,
  );
  const cerrarSelector = useStoreSesion((s) => s.cerrarSelectorProblema);

  useEffect(() => {
    if (!mostrar) return;
    const manejarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrarSelector();
    };
    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [mostrar, cerrarSelector]);

  if (!mostrar) return null;

  const manejarElegirProblema = (tipo: TipoProblemaProbabilista) => {
    seleccionarTipoProblema(tipo, true);
    if (tipo !== 'inferencia-red-bayesiana') {
      const hmm = useStoreHmm.getState();
      if (
        hmm.problemasModelo.length === 0 &&
        hmm.problemasSecuencia.length === 0
      ) {
        hmm.ejecutarProblemaHmm(tipo);
      }
    }
  };

  const manejarImportar = async (e: ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      const texto = await archivo.text();
      importarArchivoModeloJson(texto, archivo.name);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Selector de tipo de problema"
      className="ocultar-en-impresion fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-base font-bold text-slate-950">
              Seleccionar problema
            </h1>
            <p className="text-xs text-slate-600">
              Elige qué deseas resolver; el sistema asigna el algoritmo adecuado.
            </p>
          </div>
          <button
            type="button"
            onClick={cerrarSelector}
            aria-label="Cerrar selector de problema"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CATALOGO_PROBLEMAS_PROBABILISTAS.map((item) => {
            const Icono = iconoPorProblema(item.tipoProblema);
            const seleccionado = item.tipoProblema === tipoActivo;

            return (
              <button
                key={item.tipoProblema}
                type="button"
                onClick={() => manejarElegirProblema(item.tipoProblema)}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
                  seleccionado
                    ? 'border-2 border-blue-600 bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Icono
                      className={`h-4 w-4 shrink-0 ${
                        seleccionado ? 'text-blue-600' : 'text-slate-600'
                      }`}
                      aria-hidden="true"
                    />
                    <h2 className="text-xs font-bold text-slate-900">
                      {item.tituloProblema}
                    </h2>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-600">
                    {item.preguntaClave}
                  </p>
                </div>

                <span className="text-[11px] font-semibold text-blue-700">
                  Algoritmo:{' '}
                  {item.nombreAlgoritmo.replace(/^Algoritmo\s+(de\s+)?/i, '')}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={manejarImportar}
              className="sr-only"
              aria-label="Importar archivo JSON desde el selector inicial"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileUp className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Importar JSON...</span>
            </button>
          </div>

          <button
            type="button"
            onClick={cerrarSelector}
            className="h-8 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-black"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
