import { describe, expect, it } from 'vitest';
import { enumerarSecuenciasHmm } from '../hmm/enumeracionHmm';
import type { ModeloHMM } from '../hmm/tipos';
import { ejecutarViterbi } from '../hmm/viterbi';

function crearModeloClima(): ModeloHMM {
  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: 'clima-viterbi',
      titulo: 'Clima Viterbi',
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

function crearModelo3Estados(): ModeloHMM {
  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: 'seguridad-3',
      titulo: 'IDS 3 estados',
    },
    estados: [
      { id: 'N', nombre: 'Normal', posicion: { x: 80, y: 150 } },
      { id: 'S', nombre: 'Sospechoso', posicion: { x: 260, y: 80 } },
      { id: 'C', nombre: 'Comprometido', posicion: { x: 440, y: 150 } },
    ],
    simbolos: [
      { id: 'Ok', nombre: 'Tráfico normal' },
      { id: 'Alerta', nombre: 'Alerta IDS' },
      { id: 'Fuga', nombre: 'Exfiltración' },
    ],
    pi: [0.7, 0.25, 0.05],
    A: [
      [0.75, 0.2, 0.05],
      [0.25, 0.5, 0.25],
      [0.05, 0.25, 0.7],
    ],
    B: [
      [0.8, 0.18, 0.02],
      [0.2, 0.55, 0.25],
      [0.05, 0.25, 0.7],
    ],
  };
}

describe('Problema 2 HMM — Decodificación (Viterbi)', () => {
  const modeloClima = crearModeloClima();
  const secuencia = ['Pasear', 'Comprar', 'Limpiar'];

  it('calcula δ_t(j), ψ_t(j) y backtracking exactos contra cálculo manual', () => {
    const resultado = ejecutarViterbi(modeloClima, secuencia);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    const traza = resultado.valor;
    expect(traza.decisionAlgoritmo.algoritmo).toBe('viterbi');
    expect(traza.decisionAlgoritmo.tipoProblema).toBe('decodificacion-hmm');
    expect(traza.pasos).toHaveLength(3);

    // t = 1: δ_1 = [0.36, 0.04], ψ_1 = null (Rabiner 0)
    expect(traza.pasos[0]!.celdas[0]!.delta).toBeCloseTo(0.36, 12);
    expect(traza.pasos[0]!.celdas[1]!.delta).toBeCloseTo(0.04, 12);
    expect(traza.pasos[0]!.celdas[0]!.idEstadoPrevio).toBeNull();
    expect(traza.pasos[0]!.celdas[0]!.indicePrevioRabiner).toBe(0);

    // t = 2: δ_2 = [0.0756, 0.0432], ψ_2 = ['S', 'S']
    expect(traza.pasos[1]!.celdas[0]!.delta).toBeCloseTo(0.0756, 12);
    expect(traza.pasos[1]!.celdas[1]!.delta).toBeCloseTo(0.0432, 12);
    expect(traza.pasos[1]!.celdas[0]!.idEstadoPrevio).toBe('S');
    expect(traza.pasos[1]!.celdas[1]!.idEstadoPrevio).toBe('S');

    // t = 3: δ_3 = [0.005292, 0.01296], ψ_3 = ['S', 'L']
    expect(traza.pasos[2]!.celdas[0]!.delta).toBeCloseTo(0.005292, 12);
    expect(traza.pasos[2]!.celdas[1]!.delta).toBeCloseTo(0.01296, 12);
    expect(traza.pasos[2]!.celdas[0]!.idEstadoPrevio).toBe('S');
    expect(traza.pasos[2]!.celdas[1]!.idEstadoPrevio).toBe('L');

    // Backtracking global: S -> L -> L aunque δ_2(S) > δ_2(L)
    expect(traza.secuenciaOptima.ids).toEqual(['S', 'L', 'L']);
    expect(traza.secuenciaOptima.indicesRabiner).toEqual([1, 2, 2]);
    expect(traza.probabilidadOptima).toBeCloseTo(0.01296, 12);
    expect(traza.probabilidadCondicionalOptima).toBeCloseTo(0.01296 / 0.03564, 10);
    expect(traza.verificacion?.verificado).toBe(true);
  });

  it('coincide entre modo directo, modo logarítmico y fuerza bruta en modelo de 3 estados', () => {
    const modelo3 = crearModelo3Estados();
    const obs = ['Ok', 'Alerta', 'Fuga', 'Fuga', 'Alerta'];

    const resDirecto = ejecutarViterbi(modelo3, obs, { usarLogaritmo: false });
    const resLog = ejecutarViterbi(modelo3, obs, { usarLogaritmo: true });
    const enumeracion = enumerarSecuenciasHmm(modelo3, obs);

    expect(resDirecto.exito).toBe(true);
    expect(resLog.exito).toBe(true);
    if (!resDirecto.exito || !resLog.exito) return;

    expect(resDirecto.valor.secuenciaOptima.ids).toEqual(enumeracion.mejorSecuenciaIds);
    expect(resLog.valor.secuenciaOptima.ids).toEqual(enumeracion.mejorSecuenciaIds);
    expect(resDirecto.valor.probabilidadOptima).toBeCloseTo(enumeracion.mejorProbabilidad, 12);
    expect(resLog.valor.logProbabilidadOptima).toBeCloseTo(
      Math.log(enumeracion.mejorProbabilidad),
      10,
    );
  });

  it('soporta secuencias largas (T = 50) sin underflow fatal en espacio logarítmico', () => {
    const seq50 = Array.from({ length: 50 }, (_, i) =>
      i % 3 === 0 ? 'Pasear' : i % 3 === 1 ? 'Comprar' : 'Limpiar',
    );
    const resultado = ejecutarViterbi(modeloClima, seq50, { usarLogaritmo: true });
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(resultado.valor.secuenciaOptima.ids).toHaveLength(50);
    expect(Number.isFinite(resultado.valor.logProbabilidadOptima)).toBe(true);
    expect(resultado.valor.esSecuenciaImposible).toBe(false);
    expect(resultado.valor.probabilidadCondicionalOptima).toBeGreaterThan(0);
    expect(resultado.valor.probabilidadCondicionalOptima).toBeLessThanOrEqual(1);
  });

  it('maneja secuencias imposibles reportando probabilidad óptima nula', () => {
    const imposible: ModeloHMM = {
      ...modeloClima,
      B: [
        [1, 0, 0],
        [1, 0, 0],
      ],
    };
    const resultado = ejecutarViterbi(imposible, ['Pasear', 'Limpiar']);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(resultado.valor.esSecuenciaImposible).toBe(true);
    expect(resultado.valor.probabilidadOptima).toBe(0);
    expect(resultado.valor.logProbabilidadOptima).toBe(-Infinity);
    expect(resultado.valor.probabilidadCondicionalOptima).toBe(0);
  });
});
