import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

interface PropiedadesNotificacionFlotante {
  readonly tipo: 'error' | 'info' | 'exito';
  readonly mensaje: string;
  readonly rutaCiclo?: readonly string[];
  readonly clasePosicion?: string;
  readonly onCerrar: () => void;
}

/**
 * Aviso flotante compacto compartido entre el lienzo de Red Bayesiana y el lienzo HMM.
 */
export function NotificacionFlotante({
  tipo,
  mensaje,
  rutaCiclo,
  clasePosicion = 'top-4',
  onCerrar,
}: PropiedadesNotificacionFlotante) {
  const estilos =
    tipo === 'error'
      ? 'border-red-300 bg-red-50 text-red-950'
      : tipo === 'exito'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
        : 'border-slate-300 bg-white text-slate-800';

  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={`ocultar-en-impresion absolute left-4 right-4 ${clasePosicion} z-30 flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs shadow-sm ${estilos}`}
    >
      <div className="flex items-start gap-2">
        {tipo === 'error' ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
        ) : tipo === 'exito' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
        ) : (
          <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" aria-hidden="true" />
        )}
        <div>
          <p className="font-medium">{mensaje}</p>
          {rutaCiclo && rutaCiclo.length > 0 && (
            <p className="mt-0.5 font-mono text-[11px] text-red-800">
              Ciclo: {rutaCiclo.join(' → ')}
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onCerrar}
        aria-label="Cerrar notificación"
        className="rounded p-0.5 hover:bg-slate-200"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
