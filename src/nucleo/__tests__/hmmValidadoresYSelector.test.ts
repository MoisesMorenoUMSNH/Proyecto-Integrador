import { describe, expect, it } from 'vitest';
import {
  CATALOGO_PROBLEMAS_PROBABILISTAS,
  seleccionarAlgoritmoPorProblema,
} from '../hmm/selectorAlgoritmo';
import type { ModeloHMM } from '../hmm/tipos';
import {
  normalizarVectorProbabilidad,
  validarModeloHmm,
  validarSecuenciaObservaciones,
} from '../hmm/validadores';

function crearModeloClimaBase(): ModeloHMM {
  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: 'clima-base',
      titulo: 'Clima Base',
    },
    estados: [
      { id: 'S', nombre: 'Soleado', posicion: { x: 100, y: 120 } },
      { id: 'L', nombre: 'Lluvioso', posicion: { x: 340, y: 120 } },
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

describe('Selector automático de algoritmo por tipo de problema', () => {
  it('incluye las 4 opciones fundamentales de problema en el catálogo', () => {
    expect(CATALOGO_PROBLEMAS_PROBABILISTAS).toHaveLength(4);
  });

  it('asigna Eliminación de Variables a inferencia en Red Bayesiana', () => {
    const decision = seleccionarAlgoritmoPorProblema('inferencia-red-bayesiana');
    expect(decision.modulo).toBe('red-bayesiana');
    expect(decision.algoritmo).toBe('eliminacion-variables');
    expect(decision.justificacion.length).toBeGreaterThan(20);
  });

  it('asigna Forward al Problema 1 (Evaluación HMM)', () => {
    const decision = seleccionarAlgoritmoPorProblema('evaluacion-hmm');
    expect(decision.modulo).toBe('hmm');
    expect(decision.algoritmo).toBe('forward');
    expect(decision.formulaObjetivoLatex).toContain('P(O');
  });

  it('asigna Viterbi al Problema 2 (Decodificación HMM)', () => {
    const decision = seleccionarAlgoritmoPorProblema('decodificacion-hmm');
    expect(decision.modulo).toBe('hmm');
    expect(decision.algoritmo).toBe('viterbi');
    expect(decision.formulaObjetivoLatex).toContain('arg');
  });

  it('asigna Baum-Welch al Problema 3 (Aprendizaje HMM)', () => {
    const decision = seleccionarAlgoritmoPorProblema('aprendizaje-hmm');
    expect(decision.modulo).toBe('hmm');
    expect(decision.algoritmo).toBe('baum-welch');
    expect(decision.nombreAlgoritmo).toContain('Baum-Welch');
  });
});

describe('Validadores estocásticos de HMM', () => {
  it('acepta un modelo válido de 2 estados y 3 símbolos', () => {
    const modelo = crearModeloClimaBase();
    expect(validarModeloHmm(modelo)).toEqual([]);
  });

  it('rechaza menos de 2 estados o más de 10 estados', () => {
    const base = crearModeloClimaBase();
    const unEstado: ModeloHMM = {
      ...base,
      estados: [base.estados[0]!],
      pi: [1],
      A: [[1]],
      B: [[0.5, 0.3, 0.2]],
    };
    const erroresMin = validarModeloHmm(unEstado);
    expect(erroresMin.some((e) => e.codigo === 'HMM_CONTEO_ESTADOS_INVALIDO')).toBe(true);

    const onceEstados: ModeloHMM = {
      ...base,
      estados: Array.from({ length: 11 }, (_, i) => ({
        id: `S${i + 1}`,
        nombre: `Estado ${i + 1}`,
        posicion: { x: i * 50, y: 100 },
      })),
    };
    const erroresMax = validarModeloHmm(onceEstados);
    expect(erroresMax.some((e) => e.codigo === 'HMM_CONTEO_ESTADOS_INVALIDO')).toBe(true);
  });

  it('rechaza menos de 2 o más de 12 símbolos de emisión', () => {
    const base = crearModeloClimaBase();
    const treceSimbolos: ModeloHMM = {
      ...base,
      simbolos: Array.from({ length: 13 }, (_, i) => ({
        id: `v${i + 1}`,
        nombre: `Símbolo ${i + 1}`,
      })),
    };
    const errores = validarModeloHmm(treceSimbolos);
    expect(errores.some((e) => e.codigo === 'HMM_CONTEO_SIMBOLOS_INVALIDO')).toBe(true);
  });

  it('rechaza IDs duplicados en estados y símbolos', () => {
    const base = crearModeloClimaBase();
    const duplicado: ModeloHMM = {
      ...base,
      estados: [
        base.estados[0]!,
        { id: 'S', nombre: 'Duplicado', posicion: { x: 200, y: 100 } },
      ],
      simbolos: [
        base.simbolos[0]!,
        { id: 'Pasear', nombre: 'Dup' },
        base.simbolos[2]!,
      ],
    };
    const errores = validarModeloHmm(duplicado);
    expect(errores.some((e) => e.codigo === 'HMM_ID_ESTADO_DUPLICADO')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_ID_SIMBOLO_DUPLICADO')).toBe(true);
  });

  it('detecta suma inválida en pi, en filas de A y en filas de B', () => {
    const base = crearModeloClimaBase();
    const invalido: ModeloHMM = {
      ...base,
      pi: [0.7, 0.7],
      A: [
        [0.5, 0.2],
        [0.4, 0.6],
      ],
      B: [
        [0.6, 0.3, 0.1],
        [0.1, 0.1, 0.1],
      ],
    };
    const errores = validarModeloHmm(invalido);
    expect(errores.some((e) => e.codigo === 'HMM_SUMA_PI_INVALIDA')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_SUMA_FILA_A_INVALIDA')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_SUMA_FILA_B_INVALIDA')).toBe(true);
  });

  it('detecta probabilidades fuera de [0, 1] o no finitas y dimensiones inválidas', () => {
    const base = crearModeloClimaBase();
    const invalido: ModeloHMM = {
      ...base,
      pi: [-0.1, 1.1],
      A: [[1.2, -0.2]],
      B: [
        [0.5, 0.5],
        [0.2, 0.3, 0.5],
      ],
    };
    const errores = validarModeloHmm(invalido);
    expect(errores.some((e) => e.codigo === 'HMM_PROBABILIDAD_PI_FUERA_DE_RANGO')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_DIMENSION_A_INVALIDA')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_PROBABILIDAD_A_FUERA_DE_RANGO')).toBe(true);
    expect(errores.some((e) => e.codigo === 'HMM_DIMENSION_B_INVALIDA')).toBe(true);
  });

  it('valida longitud de secuencia [1..50] y pertenencia al alfabeto', () => {
    const base = crearModeloClimaBase();
    expect(validarSecuenciaObservaciones(base, ['Pasear', 'Limpiar'])).toEqual([]);
    expect(
      validarSecuenciaObservaciones(base, []).some(
        (e) => e.codigo === 'HMM_SECUENCIA_LONGITUD_INVALIDA',
      ),
    ).toBe(true);
    expect(
      validarSecuenciaObservaciones(base, Array.from({ length: 51 }, () => 'Pasear')).some(
        (e) => e.codigo === 'HMM_SECUENCIA_LONGITUD_INVALIDA',
      ),
    ).toBe(true);
    expect(
      validarSecuenciaObservaciones(base, ['Pasear', 'Nadar']).some(
        (e) => e.codigo === 'HMM_OBSERVACION_DESCONOCIDA',
      ),
    ).toBe(true);
  });

  it('normaliza vectores de probabilidad y devuelve uniforme si la suma es cero', () => {
    expect(normalizarVectorProbabilidad([2, 6, 2])).toEqual([0.2, 0.6, 0.2]);
    expect(normalizarVectorProbabilidad([0, 0])).toEqual([0.5, 0.5]);
  });
});
