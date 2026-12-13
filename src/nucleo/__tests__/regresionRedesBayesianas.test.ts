import { describe, expect, it } from 'vitest';
import ej01Crudo from '../../../ejemplos/01-ciberseguridad-3-nodos.json?raw';
import ej02Crudo from '../../../ejemplos/02-mundial-futbol-4-nodos.json?raw';
import ej03Crudo from '../../../ejemplos/03-videojuegos-5-nodos.json?raw';
import ej04Crudo from '../../../ejemplos/04-ransomware-6-nodos.json?raw';
import ej05Crudo from '../../../ejemplos/05-mundial-octavos-10-nodos.json?raw';
import ejBonusCrudo from '../../../ejemplos/bonus-consolas-multivaluada-7-nodos.json?raw';
import {
  ejecutarEliminacionVariables,
  formatearReporteMarkdown,
  parsearRedJson,
} from '../index';

const EJEMPLOS_FASE_1 = [
  { nombre: '01-ciberseguridad-3-nodos.json', crudo: ej01Crudo },
  { nombre: '02-mundial-futbol-4-nodos.json', crudo: ej02Crudo },
  { nombre: '03-videojuegos-5-nodos.json', crudo: ej03Crudo },
  { nombre: '04-ransomware-6-nodos.json', crudo: ej04Crudo },
  { nombre: '05-mundial-octavos-10-nodos.json', crudo: ej05Crudo },
  { nombre: 'bonus-consolas-multivaluada-7-nodos.json', crudo: ejBonusCrudo },
] as const;

describe('Regresión Fase 1 — Redes Bayesianas oficiales', () => {
  for (const ejemplo of EJEMPLOS_FASE_1) {
    it(`valida y resuelve todas las consultas de ${ejemplo.nombre}`, () => {
      const parseado = parsearRedJson(ejemplo.crudo);
      expect(parseado.exito).toBe(true);
      if (!parseado.exito) return;

      const red = parseado.valor;
      const consultas = red.consultasPredefinidas ?? [];
      expect(consultas.length).toBeGreaterThan(0);

      for (const consulta of consultas) {
        const resultado = ejecutarEliminacionVariables(red, {
          variablesConsulta: consulta.variablesConsulta,
          evidencia: consulta.evidencia,
          estrategia: 'minimo-relleno',
          verificarConEnumeracionCompleta: true,
        });

        expect(resultado.exito).toBe(true);
        if (!resultado.exito) continue;

        expect(resultado.traza.paso6.verdadFundamental?.verificado).toBe(true);

        if (consulta.posteriorEsperada) {
          for (const [estado, esperado] of Object.entries(consulta.posteriorEsperada)) {
            const obtenido = resultado.traza.paso6.posteriorPorEstado[estado];
            expect(obtenido).toBeDefined();
            expect(obtenido).toBeCloseTo(esperado, 4);
          }
        }

        const reporte = formatearReporteMarkdown(red, resultado.traza);
        expect(reporte).toContain(red.metadatos.titulo);
      }
    });
  }
});
