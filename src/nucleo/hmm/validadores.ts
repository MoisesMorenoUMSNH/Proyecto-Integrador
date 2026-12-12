import { EPSILON_SUMA_PROBABILIDAD } from '../dominio/tipos';
import {
  MAX_ESTADOS_HMM,
  MAX_OBSERVACIONES_HMM,
  MAX_SIMBOLOS_HMM,
  MIN_ESTADOS_HMM,
  MIN_OBSERVACIONES_HMM,
  MIN_SIMBOLOS_HMM,
  type CodigoErrorValidacionHmm,
  type ModeloHMM,
  type ProblemaValidacionHmm,
} from './tipos';

const REGEX_ID_ENTIDAD_HMM = /^[A-Za-z0-9_.-]+$/;

interface CodigosDistribucion {
  readonly dimension: CodigoErrorValidacionHmm;
  readonly rango: CodigoErrorValidacionHmm;
  readonly suma: CodigoErrorValidacionHmm;
}

function validarVectorEstocastico(
  valores: readonly number[],
  longitudEsperada: number,
  codigos: CodigosDistribucion,
  etiqueta: string,
  epsilon: number,
  idNodo?: string,
): ProblemaValidacionHmm[] {
  const problemas: ProblemaValidacionHmm[] = [];

  if (valores.length !== longitudEsperada) {
    problemas.push({
      codigo: codigos.dimension,
      severidad: 'error',
      ...(idNodo !== undefined ? { idNodo } : {}),
      mensaje: `${etiqueta} tiene longitud ${valores.length}, pero debe tener exactamente ${longitudEsperada} entrada(s).`,
      detalles: { actual: valores.length, esperada: longitudEsperada },
    });
    return problemas;
  }

  let suma = 0;
  let tieneRangoInvalido = false;

  for (let idx = 0; idx < valores.length; idx += 1) {
    const val = valores[idx];
    if (val === undefined || !Number.isFinite(val) || val < 0 || val > 1) {
      tieneRangoInvalido = true;
      problemas.push({
        codigo: codigos.rango,
        severidad: 'error',
        ...(idNodo !== undefined ? { idNodo } : {}),
        mensaje: `En ${etiqueta}, la probabilidad en la columna #${idx + 1} (${String(val)}) debe ser un número finito en [0, 1].`,
        detalles: { indiceColumna: idx, valor: val },
      });
    } else {
      suma += val;
    }
  }

  if (!tieneRangoInvalido && Math.abs(suma - 1.0) > epsilon) {
    problemas.push({
      codigo: codigos.suma,
      severidad: 'error',
      ...(idNodo !== undefined ? { idNodo } : {}),
      mensaje: `${etiqueta} suma ${suma.toFixed(6)} en lugar de 1.0 (tolerancia ±${epsilon}).`,
      detalles: { suma, tolerancia: epsilon },
    });
  }

  return problemas;
}

function validarListaEntidadesUnicas(
  elementos: readonly { readonly id: string }[],
  tipoEtiqueta: string,
  codigoInvalido: CodigoErrorValidacionHmm,
  codigoDuplicado: CodigoErrorValidacionHmm,
): ProblemaValidacionHmm[] {
  const problemas: ProblemaValidacionHmm[] = [];
  const vistos = new Set<string>();

  for (const elemento of elementos) {
    const idRecortado = elemento.id.trim();
    if (
      idRecortado.length === 0 ||
      idRecortado !== elemento.id ||
      !REGEX_ID_ENTIDAD_HMM.test(elemento.id)
    ) {
      problemas.push({
        codigo: codigoInvalido,
        severidad: 'error',
        idNodo: elemento.id,
        mensaje: `El identificador de ${tipoEtiqueta} "${elemento.id}" es inválido; usa solo letras, dígitos, guion, punto o guion bajo sin espacios.`,
      });
    }

    if (vistos.has(elemento.id)) {
      problemas.push({
        codigo: codigoDuplicado,
        severidad: 'error',
        idNodo: elemento.id,
        mensaje: `Existe más de un ${tipoEtiqueta} con el identificador "${elemento.id}".`,
      });
    } else {
      vistos.add(elemento.id);
    }
  }

  return problemas;
}

/**
 * Valida las invariantes estructurales y estocásticas de un Modelo Oculto de Markov:
 * 2 <= N <= 10 estados, 2 <= M <= 12 símbolos, IDs únicos y suma unitaria en π, A y B.
 */
export function validarModeloHmm(
  modelo: ModeloHMM,
  epsilon: number = EPSILON_SUMA_PROBABILIDAD,
): ProblemaValidacionHmm[] {
  const problemas: ProblemaValidacionHmm[] = [];
  const n = modelo.estados.length;
  const m = modelo.simbolos.length;

  if (n < MIN_ESTADOS_HMM || n > MAX_ESTADOS_HMM) {
    problemas.push({
      codigo: 'HMM_CONTEO_ESTADOS_INVALIDO',
      severidad: 'error',
      mensaje: `El HMM declara ${n} estado(s) oculto(s); debe tener entre ${MIN_ESTADOS_HMM} y ${MAX_ESTADOS_HMM}.`,
      detalles: { cantidad: n, minimo: MIN_ESTADOS_HMM, maximo: MAX_ESTADOS_HMM },
    });
  }

  if (m < MIN_SIMBOLOS_HMM || m > MAX_SIMBOLOS_HMM) {
    problemas.push({
      codigo: 'HMM_CONTEO_SIMBOLOS_INVALIDO',
      severidad: 'error',
      mensaje: `El HMM declara ${m} símbolo(s) de observación; debe tener entre ${MIN_SIMBOLOS_HMM} y ${MAX_SIMBOLOS_HMM}.`,
      detalles: { cantidad: m, minimo: MIN_SIMBOLOS_HMM, maximo: MAX_SIMBOLOS_HMM },
    });
  }

  problemas.push(
    ...validarListaEntidadesUnicas(
      modelo.estados,
      'estado oculto',
      'HMM_ID_ESTADO_INVALIDO',
      'HMM_ID_ESTADO_DUPLICADO',
    ),
    ...validarListaEntidadesUnicas(
      modelo.simbolos,
      'símbolo de observación',
      'HMM_ID_SIMBOLO_INVALIDO',
      'HMM_ID_SIMBOLO_DUPLICADO',
    ),
  );

  if (n > 0) {
    problemas.push(
      ...validarVectorEstocastico(
        modelo.pi,
        n,
        {
          dimension: 'HMM_DIMENSION_PI_INVALIDA',
          rango: 'HMM_PROBABILIDAD_PI_FUERA_DE_RANGO',
          suma: 'HMM_SUMA_PI_INVALIDA',
        },
        'El vector inicial π',
        epsilon,
      ),
    );

    if (modelo.A.length !== n) {
      problemas.push({
        codigo: 'HMM_DIMENSION_A_INVALIDA',
        severidad: 'error',
        mensaje: `La matriz de transición A tiene ${modelo.A.length} fila(s), pero debe tener ${n} fila(s).`,
        detalles: { filasActuales: modelo.A.length, filasEsperadas: n },
      });
    }
    for (let i = 0; i < modelo.A.length; i += 1) {
      const idEstado = modelo.estados[i]?.id ?? `S${i + 1}`;
      problemas.push(
        ...validarVectorEstocastico(
          modelo.A[i]!,
          n,
          {
            dimension: 'HMM_DIMENSION_A_INVALIDA',
            rango: 'HMM_PROBABILIDAD_A_FUERA_DE_RANGO',
            suma: 'HMM_SUMA_FILA_A_INVALIDA',
          },
          `La fila de transición de "${idEstado}" en A`,
          epsilon,
          idEstado,
        ),
      );
    }

    if (modelo.B.length !== n) {
      problemas.push({
        codigo: 'HMM_DIMENSION_B_INVALIDA',
        severidad: 'error',
        mensaje: `La matriz de emisión B tiene ${modelo.B.length} fila(s), pero debe tener ${n} fila(s).`,
        detalles: { filasActuales: modelo.B.length, filasEsperadas: n },
      });
    }
    if (m > 0) {
      for (let i = 0; i < modelo.B.length; i += 1) {
        const idEstado = modelo.estados[i]?.id ?? `S${i + 1}`;
        problemas.push(
          ...validarVectorEstocastico(
            modelo.B[i]!,
            m,
            {
              dimension: 'HMM_DIMENSION_B_INVALIDA',
              rango: 'HMM_PROBABILIDAD_B_FUERA_DE_RANGO',
              suma: 'HMM_SUMA_FILA_B_INVALIDA',
            },
            `La fila de emisión de "${idEstado}" en B`,
            epsilon,
            idEstado,
          ),
        );
      }
    }
  }

  return problemas;
}

/**
 * Valida la longitud (1 <= T <= 50) y pertenencia al alfabeto V de una secuencia de observaciones O.
 */
export function validarSecuenciaObservaciones(
  modelo: ModeloHMM,
  observaciones: readonly string[],
): ProblemaValidacionHmm[] {
  const problemas: ProblemaValidacionHmm[] = [];
  const tTotal = observaciones.length;

  if (tTotal < MIN_OBSERVACIONES_HMM || tTotal > MAX_OBSERVACIONES_HMM) {
    problemas.push({
      codigo: 'HMM_SECUENCIA_LONGITUD_INVALIDA',
      severidad: 'error',
      mensaje: `La secuencia de observaciones tiene longitud ${tTotal}; debe tener entre ${MIN_OBSERVACIONES_HMM} y ${MAX_OBSERVACIONES_HMM} observaciones.`,
      detalles: { longitud: tTotal, minimo: MIN_OBSERVACIONES_HMM, maximo: MAX_OBSERVACIONES_HMM },
    });
  }

  const alfabeto = new Set(modelo.simbolos.map((s) => s.id));
  for (let idx = 0; idx < observaciones.length; idx += 1) {
    const obs = observaciones[idx]!;
    if (!alfabeto.has(obs)) {
      problemas.push({
        codigo: 'HMM_OBSERVACION_DESCONOCIDA',
        severidad: 'error',
        mensaje: `La observación O_${idx + 1} = "${obs}" no pertenece al alfabeto de emisión V.`,
        detalles: { t: idx + 1, observacion: obs },
      });
    }
  }

  return problemas;
}

/** Valida conjuntamente modelo y secuencia observada en la frontera de ejecución algorítmica. */
export function validarEntradaEjecucionHmm(
  modelo: ModeloHMM,
  observaciones: readonly string[],
  epsilon: number = EPSILON_SUMA_PROBABILIDAD,
): ProblemaValidacionHmm[] {
  return [
    ...validarModeloHmm(modelo, epsilon),
    ...validarSecuenciaObservaciones(modelo, observaciones),
  ];
}

/**
 * Convierte los IDs de la secuencia de observaciones a sus índices en `modelo.simbolos`.
 * Lanza un error si algún símbolo no existe en el alfabeto del modelo.
 */
export function mapearIndicesObservaciones(
  modelo: ModeloHMM,
  observaciones: readonly string[],
): number[] {
  const indicePorSimbolo = new Map<string, number>();
  modelo.simbolos.forEach((simbolo, idx) => {
    indicePorSimbolo.set(simbolo.id, idx);
  });

  return observaciones.map((obs, idx) => {
    const pos = indicePorSimbolo.get(obs);
    if (pos === undefined) {
      throw new Error(
        `La observación O_${idx + 1} = "${obs}" no pertenece al alfabeto V del modelo.`,
      );
    }
    return pos;
  });
}

/**
 * Normaliza un vector no negativo para que sume exactamente 1.0.
 * Si todos los pesos son <= 0 o no finitos, devuelve una distribución uniforme.
 */
export function normalizarVectorProbabilidad(valores: readonly number[]): number[] {
  if (valores.length === 0) return [];
  const limpios = valores.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const suma = limpios.reduce((acc, v) => acc + v, 0);
  if (suma <= 0) {
    const uniforme = 1 / valores.length;
    return valores.map(() => uniforme);
  }
  return limpios.map((v) => v / suma);
}
