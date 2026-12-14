import type { EstadoOcultoHMM } from '../../nucleo';

interface CoordenadaHmm {
  readonly x: number;
  readonly y: number;
}

/**
 * Distribuye los estados ocultos del HMM en disposición circular o horizontal limpia
 * para minimizar cruces en grafos cíclicos y permitir lectura directa de auto-bucles.
 */
export function calcularDisenoCircularHmm(
  estados: readonly EstadoOcultoHMM[],
): Record<string, CoordenadaHmm> {
  const posiciones: Record<string, CoordenadaHmm> = {};
  if (estados.length === 0) return posiciones;

  if (estados.length === 2) {
    posiciones[estados[0]!.id] = { x: 140, y: 190 };
    posiciones[estados[1]!.id] = { x: 460, y: 190 };
    return posiciones;
  }

  const centroX = 320;
  const centroY = 230;
  const radio = Math.max(165, estados.length * 48);

  estados.forEach((estado, indice) => {
    const angulo = -Math.PI / 2 + (2 * Math.PI * indice) / estados.length;
    posiciones[estado.id] = {
      x: Math.round(centroX + radio * Math.cos(angulo)),
      y: Math.round(centroY + radio * Math.sin(angulo)),
    };
  });

  return posiciones;
}
