//Autor Leonardo Soria Raya
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { memo } from 'react';
import { formatearNumeroAcademico } from '../../nucleo';

type EmisionResumidaHmm = {
  readonly idSimbolo: string;
  readonly probabilidad: number;
};

type DatosNodoEstadoHmm = {
  readonly idEstado: string;
  readonly nombre: string;
  readonly pi: number;
  readonly emisiones: readonly EmisionResumidaHmm[];
  readonly seleccionado: boolean;
  readonly tieneErrorFila: boolean;
  readonly pasosOptimosViterbi: readonly number[];
};

export type NodoFlujoEstadoHmm = Node<DatosNodoEstadoHmm, 'estadoHmm'>;

function ComponenteNodoEstadoHmm({ data }: NodeProps<NodoFlujoEstadoHmm>) {
  const enRutaOptima = data.pasosOptimosViterbi.length > 0;

  let clasesContenedor =
    'border-slate-300 bg-white text-slate-900 shadow-xs hover:border-slate-400';
  if (data.tieneErrorFila) {
    clasesContenedor = 'border-2 border-red-500 bg-red-50/70 text-slate-900 shadow-xs';
  } else if (enRutaOptima) {
    clasesContenedor =
      'border-2 border-emerald-600 bg-emerald-50/80 text-slate-950 shadow-sm';
  }

  const anillo = data.seleccionado
    ? 'ring-2 ring-blue-600 ring-offset-2'
    : '';

  return (
    <div
      aria-label={`Estado oculto ${data.idEstado}: ${data.nombre}. Probabilidad inicial ${formatearNumeroAcademico(data.pi)}`}
      className={`relative w-[212px] rounded-2xl border p-3 transition-all select-none ${clasesContenedor} ${anillo}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        className="!h-1 !w-1 !border-0 !opacity-0 !pointer-events-none"
      />

      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="numeros-tabulares rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-800">
          π({data.idEstado}) = {formatearNumeroAcademico(data.pi)}
        </span>

        {data.tieneErrorFila ? (
          <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700">
            !Fila
          </span>
        ) : enRutaOptima ? (
          <span className="numeros-tabulares rounded-full bg-emerald-700 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
            t={data.pasosOptimosViterbi.join(',')}
          </span>
        ) : null}
      </div>

      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className="font-mono text-base font-extrabold text-slate-900 shrink-0">
          {data.idEstado}
        </span>
        <span
          className="truncate text-xs font-medium text-slate-600"
          title={data.nombre}
        >
          {data.nombre}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {data.emisiones.slice(0, 4).map((em) => (
          <span
            key={em.idSimbolo}
            className="numeros-tabulares rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-700"
          >
            {em.idSimbolo}: {formatearNumeroAcademico(em.probabilidad, 2)}
          </span>
        ))}
        {data.emisiones.length > 4 && (
          <span className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
            +{data.emisiones.length - 4}
          </span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className="!h-1 !w-1 !border-0 !opacity-0 !pointer-events-none"
      />
    </div>
  );
}

export const NodoEstadoHmm = memo(ComponenteNodoEstadoHmm);
