//Autor Leonardo Soria Raya
import {
  BaseEdge,
  EdgeLabelRenderer,
  useInternalNode,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { formatearNumeroAcademico } from '../../nucleo';

type DatosAristaTransicionHmm = {
  readonly probabilidad: number;
  readonly esAutoBucle: boolean;
  readonly esBidireccional: boolean;
  readonly centroideX: number;
  readonly centroideY: number;
  readonly pasosViterbi: readonly number[];
  readonly resaltada: boolean;
};

export type AristaFlujoHmm = Edge<DatosAristaTransicionHmm, 'transicionHmm'>;

const ANCHO_DEFECTO = 212;
const ALTO_DEFECTO = 120;

function puntoBordeRectangulo(
  cx: number,
  cy: number,
  ancho: number,
  alto: number,
  dirX: number,
  dirY: number,
  margen: number,
): { readonly x: number; readonly y: number } {
  const hw = ancho / 2 + margen;
  const hh = alto / 2 + margen;
  const tx = Math.abs(dirX) > 1e-6 ? hw / Math.abs(dirX) : Infinity;
  const ty = Math.abs(dirY) > 1e-6 ? hh / Math.abs(dirY) : Infinity;
  const t = Math.min(tx, ty);
  return {
    x: cx + t * dirX,
    y: cy + t * dirY,
  };
}

/**
 * Arista SVG personalizada para cadenas de Markov:
 * dibuja auto-bucles exteriores orientados radialmente, aristas bidireccionales
 * curvadas simétricamente sin colisión y transiciones rectas unidireccionales.
 */
export function AristaTransicionHmm({
  id,
  source,
  target,
  data,
  markerEnd,
  style,
}: EdgeProps<AristaFlujoHmm>) {
  const nodoOrigen = useInternalNode(source);
  const nodoDestino = useInternalNode(target);

  if (!nodoOrigen || !nodoDestino || !data) {
    return null;
  }

  const w1 = nodoOrigen.measured.width ?? ANCHO_DEFECTO;
  const h1 = nodoOrigen.measured.height ?? ALTO_DEFECTO;
  const cx1 = nodoOrigen.internals.positionAbsolute.x + w1 / 2;
  const cy1 = nodoOrigen.internals.positionAbsolute.y + h1 / 2;

  const w2 = nodoDestino.measured.width ?? ANCHO_DEFECTO;
  const h2 = nodoDestino.measured.height ?? ALTO_DEFECTO;
  const cx2 = nodoDestino.internals.positionAbsolute.x + w2 / 2;
  const cy2 = nodoDestino.internals.positionAbsolute.y + h2 / 2;

  let ruta = '';
  let labelX = cx1;
  let labelY = cy1;

  if (data.esAutoBucle) {
    const dxCentro = cx1 - data.centroideX;
    const dyCentro = cy1 - data.centroideY;
    const angulo =
      Math.hypot(dxCentro, dyCentro) < 10
        ? -Math.PI / 2
        : Math.atan2(dyCentro, dxCentro);

    const ang1 = angulo - 0.42;
    const ang2 = angulo + 0.42;
    const pInicio = puntoBordeRectangulo(
      cx1,
      cy1,
      w1,
      h1,
      Math.cos(ang1),
      Math.sin(ang1),
      2,
    );
    const pFin = puntoBordeRectangulo(
      cx1,
      cy1,
      w1,
      h1,
      Math.cos(ang2),
      Math.sin(ang2),
      5,
    );
    const alcance = 82;
    const c1 = {
      x: pInicio.x + alcance * Math.cos(ang1),
      y: pInicio.y + alcance * Math.sin(ang1),
    };
    const c2 = {
      x: pFin.x + alcance * Math.cos(ang2),
      y: pFin.y + alcance * Math.sin(ang2),
    };

    ruta = `M ${pInicio.x} ${pInicio.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${pFin.x} ${pFin.y}`;
    labelX = 0.125 * pInicio.x + 0.375 * c1.x + 0.375 * c2.x + 0.125 * pFin.x;
    labelY = 0.125 * pInicio.y + 0.375 * c1.y + 0.375 * c2.y + 0.125 * pFin.y;
  } else if (data.esBidireccional) {
    const dx = cx2 - cx1;
    const dy = cy2 - cy1;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;
    const desplazamiento = Math.min(48, Math.max(28, dist * 0.18));

    const ctrl = {
      x: (cx1 + cx2) / 2 - uy * desplazamiento,
      y: (cy1 + cy2) / 2 + ux * desplazamiento,
    };
    const pInicio = puntoBordeRectangulo(
      cx1,
      cy1,
      w1,
      h1,
      ctrl.x - cx1,
      ctrl.y - cy1,
      2,
    );
    const pFin = puntoBordeRectangulo(
      cx2,
      cy2,
      w2,
      h2,
      ctrl.x - cx2,
      ctrl.y - cy2,
      5,
    );

    ruta = `M ${pInicio.x} ${pInicio.y} Q ${ctrl.x} ${ctrl.y} ${pFin.x} ${pFin.y}`;
    labelX = 0.25 * pInicio.x + 0.5 * ctrl.x + 0.25 * pFin.x;
    labelY = 0.25 * pInicio.y + 0.5 * ctrl.y + 0.25 * pFin.y;
  } else {
    const pInicio = puntoBordeRectangulo(
      cx1,
      cy1,
      w1,
      h1,
      cx2 - cx1,
      cy2 - cy1,
      2,
    );
    const pFin = puntoBordeRectangulo(
      cx2,
      cy2,
      w2,
      h2,
      cx1 - cx2,
      cy1 - cy2,
      5,
    );

    ruta = `M ${pInicio.x} ${pInicio.y} L ${pFin.x} ${pFin.y}`;
    labelX = (pInicio.x + pFin.x) / 2;
    labelY = (pInicio.y + pFin.y) / 2;
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={ruta}
        interactionWidth={18}
        {...(markerEnd !== undefined ? { markerEnd } : {})}
        {...(style !== undefined ? { style } : {})}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'none',
          }}
          className={`numeros-tabulares rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold shadow-2xs ${
            data.resaltada
              ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
              : 'border-slate-300 bg-white/95 text-slate-800'
          }`}
        >
          <span>{formatearNumeroAcademico(data.probabilidad, 2)}</span>
          {data.pasosViterbi.length > 0 && (
            <span className="ml-1 text-[9px] text-emerald-700">
              [t{data.pasosViterbi.join(',')}]
            </span>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
