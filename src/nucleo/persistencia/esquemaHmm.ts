import { z } from 'zod';
import type { Resultado } from '../dominio/tipos';
import type {
  EstadoOcultoHMM,
  ModeloHMM,
  ProblemaValidacionHmm,
  SecuenciaPredefinidaHMM,
  SimboloObservacionHMM,
} from '../hmm/tipos';
import {
  validarModeloHmm,
  validarSecuenciaObservaciones,
} from '../hmm/validadores';
import { formatearRutaZod } from './esquema';

export const EsquemaEstadoOcultoHmmJson = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  descripcion: z.string().optional(),
  posicion: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
});

export const EsquemaSimboloObservacionHmmJson = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  descripcion: z.string().optional(),
});

export const EsquemaSecuenciaPredefinidaHmmJson = z.object({
  id: z.string().min(1),
  etiqueta: z.string().min(1),
  descripcion: z.string().optional(),
  problemaSugerido: z
    .enum(['evaluacion-hmm', 'decodificacion-hmm', 'aprendizaje-hmm'])
    .optional(),
  observaciones: z.array(z.string()).min(1),
  verosimilitudEsperada: z.number().finite().optional(),
  secuenciaOptimaEsperada: z.array(z.string()).optional(),
  probabilidadViterbiEsperada: z.number().finite().optional(),
});

export const EsquemaModeloHmmJson = z.object({
  tipoModelo: z.literal('hmm'),
  versionEsquema: z.literal('1.0'),
  metadatos: z.object({
    id: z.string().min(1),
    titulo: z.string().min(1).max(200),
    descripcion: z.string().optional(),
    autor: z.string().optional(),
    dominio: z.string().optional(),
    actualizadoEn: z.string().optional(),
  }),
  estados: z.array(EsquemaEstadoOcultoHmmJson),
  simbolos: z.array(EsquemaSimboloObservacionHmmJson),
  pi: z.array(z.number().finite()),
  A: z.array(z.array(z.number().finite())),
  B: z.array(z.array(z.number().finite())),
  secuenciasPredefinidas: z.array(EsquemaSecuenciaPredefinidaHmmJson).optional(),
});

function normalizarHmmParseado(
  parseado: z.infer<typeof EsquemaModeloHmmJson>,
): ModeloHMM {
  const estados: EstadoOcultoHMM[] = parseado.estados.map((e) => ({
    id: e.id,
    nombre: e.nombre,
    ...(e.descripcion !== undefined ? { descripcion: e.descripcion } : {}),
    posicion: { x: e.posicion.x, y: e.posicion.y },
  }));

  const simbolos: SimboloObservacionHMM[] = parseado.simbolos.map((s) => ({
    id: s.id,
    nombre: s.nombre,
    ...(s.descripcion !== undefined ? { descripcion: s.descripcion } : {}),
  }));

  const secuenciasPredefinidas: SecuenciaPredefinidaHMM[] | undefined =
    parseado.secuenciasPredefinidas?.map((seq) => ({
      id: seq.id,
      etiqueta: seq.etiqueta,
      ...(seq.descripcion !== undefined ? { descripcion: seq.descripcion } : {}),
      ...(seq.problemaSugerido !== undefined
        ? { problemaSugerido: seq.problemaSugerido }
        : {}),
      observaciones: [...seq.observaciones],
      ...(seq.verosimilitudEsperada !== undefined
        ? { verosimilitudEsperada: seq.verosimilitudEsperada }
        : {}),
      ...(seq.secuenciaOptimaEsperada !== undefined
        ? { secuenciaOptimaEsperada: [...seq.secuenciaOptimaEsperada] }
        : {}),
      ...(seq.probabilidadViterbiEsperada !== undefined
        ? { probabilidadViterbiEsperada: seq.probabilidadViterbiEsperada }
        : {}),
    }));

  return {
    tipoModelo: 'hmm',
    versionEsquema: '1.0',
    metadatos: {
      id: parseado.metadatos.id,
      titulo: parseado.metadatos.titulo,
      ...(parseado.metadatos.descripcion !== undefined
        ? { descripcion: parseado.metadatos.descripcion }
        : {}),
      ...(parseado.metadatos.autor !== undefined
        ? { autor: parseado.metadatos.autor }
        : {}),
      ...(parseado.metadatos.dominio !== undefined
        ? { dominio: parseado.metadatos.dominio }
        : {}),
      ...(parseado.metadatos.actualizadoEn !== undefined
        ? { actualizadoEn: parseado.metadatos.actualizadoEn }
        : {}),
    },
    estados,
    simbolos,
    pi: [...parseado.pi],
    A: parseado.A.map((fila) => [...fila]),
    B: parseado.B.map((fila) => [...fila]),
    ...(secuenciasPredefinidas !== undefined ? { secuenciasPredefinidas } : {}),
  };
}

/**
 * Valida un objeto externo hacia un ModeloHMM:
 * 1) Estructura sintáctica con Zod v4
 * 2) Invariantes estocásticas (π, A, B suman 1) y secuencias predefinidas válidas
 */
export function validarObjetoHmmCrudo(
  crudo: unknown,
): Resultado<ModeloHMM, readonly ProblemaValidacionHmm[]> {
  const parseado = EsquemaModeloHmmJson.safeParse(crudo);
  if (!parseado.success) {
    const errores: ProblemaValidacionHmm[] = parseado.error.issues.map((issue) => {
      const ruta = formatearRutaZod(issue.path);
      return {
        codigo: 'ERROR_VALIDACION_ESQUEMA',
        severidad: 'error',
        mensaje: `Error de esquema JSON HMM en "${ruta}": ${issue.message}`,
        detalles: { ruta, codigoZod: issue.code },
      };
    });
    return { exito: false, errores };
  }

  const modelo = normalizarHmmParseado(parseado.data);
  const problemas: ProblemaValidacionHmm[] = [...validarModeloHmm(modelo)];

  for (const seq of modelo.secuenciasPredefinidas ?? []) {
    problemas.push(...validarSecuenciaObservaciones(modelo, seq.observaciones));
  }

  if (problemas.length > 0) {
    return { exito: false, errores: problemas };
  }

  return { exito: true, valor: modelo };
}
