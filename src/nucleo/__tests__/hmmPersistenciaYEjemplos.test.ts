import { describe, expect, it } from 'vitest';
import ej01Crudo from '../../../ejemplos/01-ciberseguridad-3-nodos.json?raw';
import ej02Crudo from '../../../ejemplos/02-mundial-futbol-4-nodos.json?raw';
import ej03Crudo from '../../../ejemplos/03-videojuegos-5-nodos.json?raw';
import ej04Crudo from '../../../ejemplos/04-ransomware-6-nodos.json?raw';
import ej05Crudo from '../../../ejemplos/05-mundial-octavos-10-nodos.json?raw';
import ejBonusCrudo from '../../../ejemplos/bonus-consolas-multivaluada-7-nodos.json?raw';
import hmm01Crudo from '../../../ejemplos/hmm-01-clima-actividad-2-estados.json?raw';
import hmm02Crudo from '../../../ejemplos/hmm-02-ciberseguridad-ids-3-estados.json?raw';
import hmm03Crudo from '../../../ejemplos/hmm-03-mundial-ritmo-partido-4-estados.json?raw';
import hmm04Crudo from '../../../ejemplos/hmm-04-moneda-justa-cargada-2-estados.json?raw';
import hmm05Crudo from '../../../ejemplos/hmm-05-estudio-examen-2-estados.json?raw';
import hmm06Crudo from '../../../ejemplos/hmm-06-trafico-semaforo-3-estados.json?raw';
import {
  ejecutarBaumWelch,
  ejecutarEvaluacionHmm,
  ejecutarViterbi,
  formatearReporteHmmMarkdown,
  parsearDocumentoModeloJson,
  parsearHmmJson,
  serializarHmmJson,
} from '../index';

const EJEMPLOS_HMM = [
  { nombre: 'hmm-01-clima-actividad-2-estados.json', crudo: hmm01Crudo, estados: 2 },
  { nombre: 'hmm-02-ciberseguridad-ids-3-estados.json', crudo: hmm02Crudo, estados: 3 },
  { nombre: 'hmm-03-mundial-ritmo-partido-4-estados.json', crudo: hmm03Crudo, estados: 4 },
  { nombre: 'hmm-04-moneda-justa-cargada-2-estados.json', crudo: hmm04Crudo, estados: 2 },
  { nombre: 'hmm-05-estudio-examen-2-estados.json', crudo: hmm05Crudo, estados: 2 },
  { nombre: 'hmm-06-trafico-semaforo-3-estados.json', crudo: hmm06Crudo, estados: 3 },
] as const;

describe('Persistencia retrocompatible, ejemplos oficiales HMM y reportes', () => {
  it('detecta automáticamente los 6 JSON de Redes Bayesianas de Fase 1 sin romper su esquema', () => {
    for (const crudo of [
      ej01Crudo,
      ej02Crudo,
      ej03Crudo,
      ej04Crudo,
      ej05Crudo,
      ejBonusCrudo,
    ]) {
      const doc = parsearDocumentoModeloJson(crudo);
      expect(doc.exito).toBe(true);
      if (doc.exito) {
        expect(doc.valor.tipoModelo).toBe('red-bayesiana');
      }
    }
  });

  for (const ejemplo of EJEMPLOS_HMM) {
    it(`valida, ejecuta los 3 algoritmos, re-serializa y reporta ${ejemplo.nombre}`, () => {
      const doc = parsearDocumentoModeloJson(ejemplo.crudo);
      expect(doc.exito).toBe(true);
      if (!doc.exito || doc.valor.tipoModelo !== 'hmm') return;

      const modelo = doc.valor.modelo;
      expect(modelo.estados).toHaveLength(ejemplo.estados);

      // Ida y vuelta JSON sin pérdida
      const serializado = serializarHmmJson(modelo);
      const reimportado = parsearHmmJson(serializado);
      expect(reimportado.exito).toBe(true);
      if (reimportado.exito) {
        expect(reimportado.valor).toEqual(modelo);
      }

      const secuencias = modelo.secuenciasPredefinidas ?? [];
      expect(secuencias.length).toBe(3);

      for (const seq of secuencias) {
        if (seq.problemaSugerido === 'evaluacion-hmm') {
          const ev = ejecutarEvaluacionHmm(modelo, seq.observaciones);
          expect(ev.exito).toBe(true);
          if (!ev.exito) continue;
          expect(ev.valor.verificacion.coincideForwardBackward).toBe(true);
          expect(ev.valor.verificacion.verdadFundamental?.verificado).toBe(true);
          if (seq.verosimilitudEsperada !== undefined) {
            expect(ev.valor.probabilidad).toBeCloseTo(seq.verosimilitudEsperada, 10);
          }
          const md = formatearReporteHmmMarkdown(modelo, {
            tipo: 'evaluacion',
            traza: ev.valor,
          });
          expect(md).toContain(modelo.metadatos.titulo);
          expect(md).toContain('Algoritmo Forward');
        } else if (seq.problemaSugerido === 'decodificacion-hmm') {
          const vit = ejecutarViterbi(modelo, seq.observaciones);
          expect(vit.exito).toBe(true);
          if (!vit.exito) continue;
          expect(vit.valor.verificacion?.verificado).toBe(true);
          if (seq.secuenciaOptimaEsperada) {
            expect(vit.valor.secuenciaOptima.ids).toEqual(seq.secuenciaOptimaEsperada);
          }
          if (seq.probabilidadViterbiEsperada !== undefined) {
            expect(vit.valor.probabilidadOptima).toBeCloseTo(
              seq.probabilidadViterbiEsperada,
              10,
            );
          }
          const md = formatearReporteHmmMarkdown(modelo, {
            tipo: 'decodificacion',
            traza: vit.valor,
          });
          expect(md).toContain('Viterbi');
        } else if (seq.problemaSugerido === 'aprendizaje-hmm') {
          const bw = ejecutarBaumWelch(modelo, seq.observaciones);
          expect(bw.exito).toBe(true);
          if (!bw.exito) continue;
          expect(bw.valor.esMonotona).toBe(true);
          const md = formatearReporteHmmMarkdown(modelo, {
            tipo: 'aprendizaje',
            traza: bw.valor,
          });
          expect(md).toContain('Baum-Welch');
        }
      }
    });
  }

  it('rechaza JSON sintácticamente inválido, tipoModelo desconocido, filas estocásticas inválidas y secuencias con símbolos desconocidos', () => {
    const malJson = parsearHmmJson('{ invalido');
    expect(malJson.exito).toBe(false);

    const tipoDesconocido = parsearDocumentoModeloJson(
      JSON.stringify({ tipoModelo: 'otro', versionEsquema: '1.0' }),
    );
    expect(tipoDesconocido.exito).toBe(false);

    const objetoBase = JSON.parse(hmm01Crudo) as Record<string, unknown>;
    const sumaInvalida = parsearHmmJson(
      JSON.stringify({ ...objetoBase, pi: [0.9, 0.9] }),
    );
    expect(sumaInvalida.exito).toBe(false);
    if (!sumaInvalida.exito) {
      expect(sumaInvalida.errores.some((e) => e.codigo === 'HMM_SUMA_PI_INVALIDA')).toBe(
        true,
      );
    }

    const obsInvalida = parsearHmmJson(
      JSON.stringify({
        ...objetoBase,
        secuenciasPredefinidas: [
          {
            id: 'seq-bad',
            etiqueta: 'Mala',
            observaciones: ['SimboloFantasma'],
          },
        ],
      }),
    );
    expect(obsInvalida.exito).toBe(false);
    if (!obsInvalida.exito) {
      expect(
        obsInvalida.errores.some((e) => e.codigo === 'HMM_OBSERVACION_DESCONOCIDA'),
      ).toBe(true);
    }
  });
});
