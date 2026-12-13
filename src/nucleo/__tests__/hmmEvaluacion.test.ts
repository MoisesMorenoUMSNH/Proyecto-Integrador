import { describe, expect, it } from 'vitest';
import { enumerarSecuenciasHmm } from '../hmm/enumeracionHmm';
import { ejecutarBackward, ejecutarEvaluacionHmm } from '../hmm/backward';
import { ejecutarForward } from '../hmm/forward';
import type { ModeloHMM } from '../hmm/tipos';

function crearModeloClima(): ModeloHMM {
  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: 'clima-2-estados',
      titulo: 'Clima Soleado/Lluvioso',
    },
    estados: [
      { id: 'S', nombre: 'Soleado', posicion: { x: 100, y: 150 } },
      { id: 'L', nombre: 'Lluvioso', posicion: { x: 340, y: 150 } },
    ],
    simbolos: [
      { id: 'Pasear', nombre: 'Pasear' },
      { id: 'Comprar', nombre: 'Comprar' },
      { id: 'Limpiar', nombre: 'Limpiar' },
    ],
    pi: [0.6, 0.4],
    A: [
      [0.7, 0.3],
      [0.4, 0.6],
    ],
    B: [
      [0.6, 0.3, 0.1],
      [0.1, 0.4, 0.5],
    ],
  };
}

describe('Problema 1 HMM — Evaluación (Forward, Backward y Enumeración)', () => {
  const modelo = crearModeloClima();
  const secuencia = ['Pasear', 'Comprar', 'Limpiar'];

  it('calcula paso a paso la tabla α_t(i) de Forward coincidiendo con cálculo manual', () => {
    const forward = ejecutarForward(modelo, secuencia);
    expect(forward.pasos).toHaveLength(3);

    // t = 1
    expect(forward.pasos[0]!.t).toBe(1);
    expect(forward.pasos[0]!.celdas[0]!.valor).toBeCloseTo(0.36, 12);
    expect(forward.pasos[0]!.celdas[1]!.valor).toBeCloseTo(0.04, 12);

    // t = 2
    expect(forward.pasos[1]!.t).toBe(2);
    expect(forward.pasos[1]!.celdas[0]!.valor).toBeCloseTo(0.0804, 12);
    expect(forward.pasos[1]!.celdas[1]!.valor).toBeCloseTo(0.0528, 12);

    // t = 3
    expect(forward.pasos[2]!.t).toBe(3);
    expect(forward.pasos[2]!.celdas[0]!.valor).toBeCloseTo(0.00774, 12);
    expect(forward.pasos[2]!.celdas[1]!.valor).toBeCloseTo(0.0279, 12);

    expect(forward.probabilidad).toBeCloseTo(0.03564, 12);
    expect(Math.exp(forward.logProbabilidad)).toBeCloseTo(0.03564, 12);
    expect(forward.esSecuenciaImposible).toBe(false);
  });

  it('calcula paso a paso la tabla β_t(i) de Backward coincidiendo con Forward y cálculo manual', () => {
    const backward = ejecutarBackward(modelo, secuencia);
    expect(backward.pasos).toHaveLength(3);

    // t = 1
    expect(backward.pasos[0]!.t).toBe(1);
    expect(backward.pasos[0]!.celdas[0]!.valor).toBeCloseTo(0.087, 12);
    expect(backward.pasos[0]!.celdas[1]!.valor).toBeCloseTo(0.108, 12);

    // t = 2
    expect(backward.pasos[1]!.t).toBe(2);
    expect(backward.pasos[1]!.celdas[0]!.valor).toBeCloseTo(0.22, 12);
    expect(backward.pasos[1]!.celdas[1]!.valor).toBeCloseTo(0.34, 12);

    // t = 3
    expect(backward.pasos[2]!.t).toBe(3);
    expect(backward.pasos[2]!.celdas[0]!.valor).toBe(1);
    expect(backward.pasos[2]!.celdas[1]!.valor).toBe(1);

    expect(backward.probabilidad).toBeCloseTo(0.03564, 12);
  });

  it('ejecutarEvaluacionHmm selecciona Forward automáticamente y verifica contra enumeración exhaustiva', () => {
    const resultado = ejecutarEvaluacionHmm(modelo, secuencia);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    const { traza } = { traza: resultado.valor };
    expect(traza.decisionAlgoritmo.algoritmo).toBe('forward');
    expect(traza.decisionAlgoritmo.tipoProblema).toBe('evaluacion-hmm');
    expect(traza.probabilidad).toBeCloseTo(0.03564, 12);
    expect(traza.verificacion.coincideForwardBackward).toBe(true);
    expect(traza.verificacion.diferenciaForwardBackward).toBeLessThan(1e-12);
    expect(traza.verificacion.verdadFundamental?.verificado).toBe(true);

    const enumeracion = enumerarSecuenciasHmm(modelo, secuencia);
    expect(enumeracion.rutasEnumeradas).toBe(8);
    expect(enumeracion.probabilidadTotal).toBeCloseTo(0.03564, 12);
  });

  it('maneja secuencias imposibles (probabilidad de emisión nula) sin NaN', () => {
    const imposible: ModeloHMM = {
      ...modelo,
      B: [
        [1, 0, 0],
        [1, 0, 0],
      ],
    };
    const resultado = ejecutarEvaluacionHmm(imposible, ['Limpiar']);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(resultado.valor.esSecuenciaImposible).toBe(true);
    expect(resultado.valor.probabilidad).toBe(0);
    expect(resultado.valor.logProbabilidad).toBe(-Infinity);
    expect(resultado.valor.verificacion.coincideForwardBackward).toBe(true);
  });

  it('mantiene estabilidad numérica en secuencias largas (T = 50) mediante escalamiento', () => {
    const secuenciaLarga = Array.from({ length: 50 }, (_, i) =>
      i % 2 === 0 ? 'Pasear' : 'Limpiar',
    );
    const resultado = ejecutarEvaluacionHmm(modelo, secuenciaLarga);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(Number.isFinite(resultado.valor.logProbabilidad)).toBe(true);
    expect(resultado.valor.logProbabilidad).toBeLessThan(0);
    expect(resultado.valor.esSecuenciaImposible).toBe(false);
  });

  it('rechaza entradas inválidas con errores estructurados antes de calcular', () => {
    const resultado = ejecutarEvaluacionHmm(modelo, ['Inexistente']);
    expect(resultado.exito).toBe(false);
    if (resultado.exito) return;
    expect(resultado.errores[0]?.codigo).toBe('HMM_OBSERVACION_DESCONOCIDA');
  });
});
