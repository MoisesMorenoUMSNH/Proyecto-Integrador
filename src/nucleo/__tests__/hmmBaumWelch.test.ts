import { describe, expect, it } from 'vitest';
import { ejecutarBaumWelch } from '../hmm/baumWelch';
import { DEFAULT_MAX_ITERACIONES_BAUM_WELCH, type ModeloHMM } from '../hmm/tipos';
import { validarModeloHmm } from '../hmm/validadores';

function crearModeloClimaInicial(): ModeloHMM {
  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: 'clima-bw',
      titulo: 'Clima para Baum-Welch',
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

describe('Problema 3 HMM — Aprendizaje / Entrenamiento (Baum-Welch EM)', () => {
  it('mantiene inmutable λ^(0), cumple invariantes de γ y ξ, es monótono y produce λ* estocástico válido', () => {
    const inicial = crearModeloClimaInicial();
    const copiaInicial = structuredClone(inicial);
    const observaciones = [
      'Pasear',
      'Pasear',
      'Comprar',
      'Limpiar',
      'Limpiar',
      'Comprar',
      'Pasear',
      'Pasear',
    ];

    const resultado = ejecutarBaumWelch(inicial, observaciones);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    const traza = resultado.valor;
    expect(traza.decisionAlgoritmo.algoritmo).toBe('baum-welch');
    expect(traza.decisionAlgoritmo.tipoProblema).toBe('aprendizaje-hmm');
    expect(traza.configuracion.maxIteraciones).toBe(DEFAULT_MAX_ITERACIONES_BAUM_WELCH);
    expect(traza.modeloInicial).toEqual(copiaInicial);
    expect(inicial).toEqual(copiaInicial);

    expect(traza.iteraciones.length).toBeGreaterThan(0);
    expect(traza.iteraciones.length).toBeLessThanOrEqual(DEFAULT_MAX_ITERACIONES_BAUM_WELCH);
    expect(traza.esMonotona).toBe(true);
    expect(validarModeloHmm(traza.modeloAprendido)).toEqual([]);

    for (const iter of traza.iteraciones) {
      expect(iter.logProbabilidadNueva).toBeGreaterThanOrEqual(
        iter.logProbabilidadPrevia - 1e-11,
      );
      expect(validarModeloHmm(iter.modeloActualizado)).toEqual([]);

      // ∑_i γ_t(i) = 1 para todo t = 1..T
      expect(iter.gamma).toHaveLength(observaciones.length);
      for (const filaGamma of iter.gamma) {
        const sumaGamma = filaGamma.reduce((a, b) => a + b, 0);
        expect(sumaGamma).toBeCloseTo(1.0, 10);
      }

      // ∑_i ∑_j ξ_t(i, j) = 1 y ∑_j ξ_t(i, j) = γ_t(i) para todo t = 1..T-1
      expect(iter.xi).toHaveLength(observaciones.length - 1);
      for (let idxT = 0; idxT < iter.xi.length; idxT += 1) {
        const matrizXi = iter.xi[idxT]!;
        let sumaTotalXi = 0;
        for (let i = 0; i < inicial.estados.length; i += 1) {
          const sumaFilaXi = matrizXi[i]!.reduce((a, b) => a + b, 0);
          expect(sumaFilaXi).toBeCloseTo(iter.gamma[idxT]![i]!, 10);
          sumaTotalXi += sumaFilaXi;
        }
        expect(sumaTotalXi).toBeCloseTo(1.0, 10);
      }
    }

    const primerLog = traza.historialVerosimilitud[0]!.logProbabilidad;
    const ultimoLog =
      traza.historialVerosimilitud[traza.historialVerosimilitud.length - 1]!
        .logProbabilidad;
    expect(ultimoLog).toBeGreaterThanOrEqual(primerLog);
  });

  it('converge con tolerancia 1e-6 cuando se permiten suficientes iteraciones', () => {
    const inicial = crearModeloClimaInicial();
    const observaciones = [
      'Pasear',
      'Pasear',
      'Comprar',
      'Limpiar',
      'Limpiar',
      'Pasear',
    ];
    const resultado = ejecutarBaumWelch(inicial, observaciones, {
      maxIteraciones: 150,
      tolerancia: 1e-6,
    });
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(resultado.valor.convergio).toBe(true);
    expect(resultado.valor.motivoParada).toBe('convergencia-tolerancia');
    const ultimaIter =
      resultado.valor.iteraciones[resultado.valor.iteraciones.length - 1]!;
    expect(Math.abs(ultimaIter.deltaLogProbabilidad)).toBeLessThan(1e-6);
  });

  it('maneja correctamente T = 1 y estados inalcanzables sin producir NaN', () => {
    const conEstadoInalcanzable: ModeloHMM = {
      ...crearModeloClimaInicial(),
      pi: [1.0, 0.0],
      A: [
        [1.0, 0.0],
        [0.4, 0.6],
      ],
    };

    const resT1 = ejecutarBaumWelch(conEstadoInalcanzable, ['Pasear']);
    expect(resT1.exito).toBe(true);
    if (!resT1.exito) return;
    expect(validarModeloHmm(resT1.valor.modeloAprendido)).toEqual([]);
    expect(resT1.valor.modeloAprendido.A).toEqual(conEstadoInalcanzable.A);

    const resInalcanzable = ejecutarBaumWelch(conEstadoInalcanzable, [
      'Pasear',
      'Comprar',
      'Limpiar',
    ]);
    expect(resInalcanzable.exito).toBe(true);
    if (!resInalcanzable.exito) return;
    expect(validarModeloHmm(resInalcanzable.valor.modeloAprendido)).toEqual([]);
  });

  it('detiene con motivo explícito cuando la secuencia tiene verosimilitud inicial nula', () => {
    const imposible: ModeloHMM = {
      ...crearModeloClimaInicial(),
      B: [
        [1, 0, 0],
        [1, 0, 0],
      ],
    };
    const resultado = ejecutarBaumWelch(imposible, ['Limpiar', 'Pasear']);
    expect(resultado.exito).toBe(true);
    if (!resultado.exito) return;

    expect(resultado.valor.convergio).toBe(false);
    expect(resultado.valor.motivoParada).toBe('verosimilitud-inicial-nula');
    expect(resultado.valor.iteraciones).toHaveLength(0);
  });

  it('rechaza parámetros inválidos de Baum-Welch (maxIteraciones > 200 o <= 0, tolerancia <= 0)', () => {
    const modelo = crearModeloClimaInicial();
    const resMax = ejecutarBaumWelch(modelo, ['Pasear'], { maxIteraciones: 201 });
    expect(resMax.exito).toBe(false);
    if (!resMax.exito) {
      expect(resMax.errores[0]?.codigo).toBe('HMM_PARAMETROS_BAUM_WELCH_INVALIDOS');
    }

    const resTol = ejecutarBaumWelch(modelo, ['Pasear'], { tolerancia: 0 });
    expect(resTol.exito).toBe(false);
    if (!resTol.exito) {
      expect(resTol.errores[0]?.codigo).toBe('HMM_PARAMETROS_BAUM_WELCH_INVALIDOS');
    }
  });
});
