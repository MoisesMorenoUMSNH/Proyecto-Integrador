import {
  parsearHmmJson,
  parsearRedJson,
  type ModeloHMM,
  type RedBayesiana,
} from '../nucleo';

import ejemplo01Crudo from '../../ejemplos/01-ciberseguridad-3-nodos.json?raw';
import ejemplo02Crudo from '../../ejemplos/02-mundial-futbol-4-nodos.json?raw';
import ejemplo03Crudo from '../../ejemplos/03-videojuegos-5-nodos.json?raw';
import ejemplo04Crudo from '../../ejemplos/04-ransomware-6-nodos.json?raw';
import ejemplo05Crudo from '../../ejemplos/05-mundial-octavos-10-nodos.json?raw';
import ejemploBonusCrudo from '../../ejemplos/bonus-consolas-multivaluada-7-nodos.json?raw';

import hmm01Crudo from '../../ejemplos/hmm-01-clima-actividad-2-estados.json?raw';
import hmm02Crudo from '../../ejemplos/hmm-02-ciberseguridad-ids-3-estados.json?raw';
import hmm03Crudo from '../../ejemplos/hmm-03-mundial-ritmo-partido-4-estados.json?raw';
import hmm04Crudo from '../../ejemplos/hmm-04-moneda-justa-cargada-2-estados.json?raw';
import hmm05Crudo from '../../ejemplos/hmm-05-estudio-examen-2-estados.json?raw';
import hmm06Crudo from '../../ejemplos/hmm-06-trafico-semaforo-3-estados.json?raw';

interface ElementoGaleriaEjemplo {
  readonly id: string;
  readonly nombreArchivo: string;
  readonly etiquetaMenu: string;
  readonly cantidadNodos: number;
  readonly red: RedBayesiana;
}

interface ElementoGaleriaEjemploHmm {
  readonly id: string;
  readonly nombreArchivo: string;
  readonly etiquetaMenu: string;
  readonly cantidadEstados: number;
  readonly modelo: ModeloHMM;
}

function cargarRedEjemploSeguro(
  nombreArchivo: string,
  etiquetaMenu: string,
  jsonCrudo: string,
): ElementoGaleriaEjemplo {
  const resultado = parsearRedJson(jsonCrudo);
  if (!resultado.exito) {
    throw new Error(
      `Error al cargar el ejemplo oficial "${nombreArchivo}": ${resultado.errores
        .map((e) => e.mensaje)
        .join('; ')}`,
    );
  }
  return {
    id: resultado.valor.metadatos.id,
    nombreArchivo,
    etiquetaMenu,
    cantidadNodos: resultado.valor.nodos.length,
    red: resultado.valor,
  };
}

function cargarHmmEjemploSeguro(
  nombreArchivo: string,
  etiquetaMenu: string,
  jsonCrudo: string,
): ElementoGaleriaEjemploHmm {
  const resultado = parsearHmmJson(jsonCrudo);
  if (!resultado.exito) {
    throw new Error(
      `Error al cargar el ejemplo HMM "${nombreArchivo}": ${resultado.errores
        .map((e) => e.mensaje)
        .join('; ')}`,
    );
  }
  return {
    id: resultado.valor.metadatos.id,
    nombreArchivo,
    etiquetaMenu,
    cantidadEstados: resultado.valor.estados.length,
    modelo: resultado.valor,
  };
}

export const CATALOGO_EJEMPLOS: readonly ElementoGaleriaEjemplo[] = [
  cargarRedEjemploSeguro(
    '01-ciberseguridad-3-nodos.json',
    '1. Phishing (3 nodos)',
    ejemplo01Crudo,
  ),
  cargarRedEjemploSeguro(
    '02-mundial-futbol-4-nodos.json',
    '2. Mundial (4 nodos)',
    ejemplo02Crudo,
  ),
  cargarRedEjemploSeguro(
    '03-videojuegos-5-nodos.json',
    '3. Videojuegos (5 nodos)',
    ejemplo03Crudo,
  ),
  cargarRedEjemploSeguro(
    '04-ransomware-6-nodos.json',
    '4. Ransomware (6 nodos)',
    ejemplo04Crudo,
  ),
  cargarRedEjemploSeguro(
    'bonus-consolas-multivaluada-7-nodos.json',
    '5. Consolas Multivaluada (7 nodos)',
    ejemploBonusCrudo,
  ),
  cargarRedEjemploSeguro(
    '05-mundial-octavos-10-nodos.json',
    '6. Octavos Mundial (10 nodos)',
    ejemplo05Crudo,
  ),
];

export const CATALOGO_EJEMPLOS_HMM: readonly ElementoGaleriaEjemploHmm[] = [
  cargarHmmEjemploSeguro(
    'hmm-01-clima-actividad-2-estados.json',
    '1. Clima (2 estados)',
    hmm01Crudo,
  ),
  cargarHmmEjemploSeguro(
    'hmm-02-ciberseguridad-ids-3-estados.json',
    '2. Monitoreo IDS (3 estados)',
    hmm02Crudo,
  ),
  cargarHmmEjemploSeguro(
    'hmm-03-mundial-ritmo-partido-4-estados.json',
    '3. Ritmo Mundial (4 estados)',
    hmm03Crudo,
  ),
  cargarHmmEjemploSeguro(
    'hmm-04-moneda-justa-cargada-2-estados.json',
    '4. Moneda (2 estados)',
    hmm04Crudo,
  ),
  cargarHmmEjemploSeguro(
    'hmm-05-estudio-examen-2-estados.json',
    '5. Estudio y Examen (2 estados)',
    hmm05Crudo,
  ),
  cargarHmmEjemploSeguro(
    'hmm-06-trafico-semaforo-3-estados.json',
    '6. Tráfico Urbano (3 estados)',
    hmm06Crudo,
  ),
];
