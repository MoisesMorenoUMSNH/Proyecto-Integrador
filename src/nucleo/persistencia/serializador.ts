import type {
  ProblemaValidacion,
  RedBayesiana,
  Resultado,
} from '../dominio/tipos';
import type { ModeloHMM, ProblemaValidacionHmm } from '../hmm/tipos';
import { validarObjetoRedCrudo } from './esquema';
import { validarObjetoHmmCrudo } from './esquemaHmm';

export type DocumentoModelo =
  | { readonly tipoModelo: 'red-bayesiana'; readonly modelo: RedBayesiana }
  | { readonly tipoModelo: 'hmm'; readonly modelo: ModeloHMM };

function parsearJsonCrudo(
  textoJson: string,
): { readonly ok: true; readonly crudo: unknown } | { readonly ok: false; readonly mensaje: string } {
  try {
    return { ok: true, crudo: JSON.parse(textoJson) };
  } catch (error) {
    const detalle = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      mensaje: `El archivo no contiene JSON válido (RFC 8259): ${detalle}`,
    };
  }
}

/**
 * Parsea y valida el contenido textual de un archivo `.json` hacia una entidad inmutable `RedBayesiana`.
 * Nunca lanza excepciones no controladas ante sintaxis malformada o probabilidades inválidas;
 * devuelve diagnósticos estructurados en español.
 */
export function parsearRedJson(textoJson: string): Resultado<RedBayesiana> {
  const crudo = parsearJsonCrudo(textoJson);
  if (!crudo.ok) {
    return {
      exito: false,
      errores: [
        {
          codigo: 'ERROR_VALIDACION_ESQUEMA',
          severidad: 'error',
          mensaje: crudo.mensaje,
        },
      ],
    };
  }

  return validarObjetoRedCrudo(crudo.crudo);
}

/**
 * Serializa una `RedBayesiana` sin pérdida hacia JSON formateado preservando metadatos,
 * coordenadas visuales (x, y), estados, etiquetas de estados, CPTs y consultas predefinidas.
 */
export function serializarRedJson(
  red: RedBayesiana,
  espaciosIndentacion: number = 2,
): string {
  return `${JSON.stringify(red, null, espaciosIndentacion)}\n`;
}

/**
 * Parsea y valida un archivo `.json` hacia una entidad inmutable `ModeloHMM`.
 */
export function parsearHmmJson(
  textoJson: string,
): Resultado<ModeloHMM, readonly ProblemaValidacionHmm[]> {
  const crudo = parsearJsonCrudo(textoJson);
  if (!crudo.ok) {
    return {
      exito: false,
      errores: [
        {
          codigo: 'ERROR_VALIDACION_ESQUEMA',
          severidad: 'error',
          mensaje: crudo.mensaje,
        },
      ],
    };
  }

  return validarObjetoHmmCrudo(crudo.crudo);
}

/**
 * Serializa un `ModeloHMM` sin pérdida hacia JSON formateado.
 */
export function serializarHmmJson(
  modelo: ModeloHMM,
  espaciosIndentacion: number = 2,
): string {
  return `${JSON.stringify(modelo, null, espaciosIndentacion)}\n`;
}

/**
 * Parser unificado retrocompatible: distingue automáticamente entre un JSON de Red Bayesiana
 * (incluidos los archivos de la Fase 1 sin campo `tipoModelo`) y un JSON de HMM (`tipoModelo: "hmm"`).
 */
export function parsearDocumentoModeloJson(
  textoJson: string,
): Resultado<DocumentoModelo, readonly (ProblemaValidacion | ProblemaValidacionHmm)[]> {
  const parseo = parsearJsonCrudo(textoJson);
  if (!parseo.ok) {
    return {
      exito: false,
      errores: [
        {
          codigo: 'ERROR_VALIDACION_ESQUEMA',
          severidad: 'error',
          mensaje: parseo.mensaje,
        },
      ],
    };
  }

  const crudo = parseo.crudo;
  if (typeof crudo === 'object' && crudo !== null && 'tipoModelo' in crudo) {
    const tipo = (crudo as { tipoModelo?: unknown }).tipoModelo;
    if (tipo === 'hmm') {
      const resHmm = validarObjetoHmmCrudo(crudo);
      return resHmm.exito
        ? { exito: true, valor: { tipoModelo: 'hmm', modelo: resHmm.valor } }
        : resHmm;
    }
    if (tipo !== undefined && tipo !== 'red-bayesiana') {
      return {
        exito: false,
        errores: [
          {
            codigo: 'ERROR_VALIDACION_ESQUEMA',
            severidad: 'error',
            mensaje: `Tipo de modelo no soportado: "${String(tipo)}". Se esperaba "red-bayesiana" o "hmm".`,
          },
        ],
      };
    }
  }

  const resRed = validarObjetoRedCrudo(crudo);
  return resRed.exito
    ? { exito: true, valor: { tipoModelo: 'red-bayesiana', modelo: resRed.valor } }
    : resRed;
}
