/**
 * Contratos puros del dominio de Modelos Ocultos de Markov (HMM).
 * Convención académica: notación clásica de Rabiner con índices temporales t = 1, ..., T.
 */
import type { ProblemaValidacion, Resultado } from '../dominio/tipos';

export const MIN_ESTADOS_HMM = 2;
export const MAX_ESTADOS_HMM = 10;

export const MIN_SIMBOLOS_HMM = 2;
export const MAX_SIMBOLOS_HMM = 12;

export const MIN_OBSERVACIONES_HMM = 1;
export const MAX_OBSERVACIONES_HMM = 50;

export const DEFAULT_MAX_ITERACIONES_BAUM_WELCH = 25;
export const MAX_ITERACIONES_BAUM_WELCH = 20000;
export const DEFAULT_TOLERANCIA_BAUM_WELCH = 1e-6;

/** Tipos de problema seleccionables por el usuario al iniciar o cambiar de tarea. */
export type TipoProblemaProbabilista =
  | 'inferencia-red-bayesiana'
  | 'evaluacion-hmm'
  | 'decodificacion-hmm'
  | 'aprendizaje-hmm';

export type TipoProblemaHmm = Exclude<
  TipoProblemaProbabilista,
  'inferencia-red-bayesiana'
>;

export type AlgoritmoSeleccionado =
  | 'eliminacion-variables'
  | 'forward'
  | 'viterbi'
  | 'baum-welch';

export type ModuloAplicacion = 'red-bayesiana' | 'hmm';

/** Decisión automática del algoritmo idóneo y su justificación matemática. */
export interface DecisionAlgoritmo {
  readonly tipoProblema: TipoProblemaProbabilista;
  readonly modulo: ModuloAplicacion;
  readonly tituloProblema: string;
  readonly preguntaClave: string;
  readonly algoritmo: AlgoritmoSeleccionado;
  readonly nombreAlgoritmo: string;
  readonly formulaObjetivoLatex: string;
  readonly complejidadTemporal: string;
  readonly justificacion: string;
}

export interface EstadoOcultoHMM {
  readonly id: string;
  readonly nombre: string;
  readonly descripcion?: string;
  readonly posicion: { readonly x: number; readonly y: number };
}

export interface SimboloObservacionHMM {
  readonly id: string;
  readonly nombre: string;
  readonly descripcion?: string;
}

export interface SecuenciaPredefinidaHMM {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion?: string;
  readonly problemaSugerido?: TipoProblemaHmm;
  readonly observaciones: readonly string[];
  readonly verosimilitudEsperada?: number;
  readonly secuenciaOptimaEsperada?: readonly string[];
  readonly probabilidadViterbiEsperada?: number;
}

/** Entidad raíz inmutable que representa un Modelo Oculto de Markov λ = (A, B, π). */
export interface ModeloHMM {
  readonly tipoModelo: 'hmm';
  readonly versionEsquema: '1.0';
  readonly metadatos: {
    readonly id: string;
    readonly titulo: string;
    readonly descripcion?: string;
    readonly autor?: string;
    readonly dominio?: string;
    readonly actualizadoEn?: string;
  };
  readonly estados: readonly EstadoOcultoHMM[];
  readonly simbolos: readonly SimboloObservacionHMM[];
  readonly pi: readonly number[];
  readonly A: readonly (readonly number[])[];
  readonly B: readonly (readonly number[])[];
  readonly secuenciasPredefinidas?: readonly SecuenciaPredefinidaHMM[];
}

export type CodigoErrorValidacionHmm =
  | 'ERROR_VALIDACION_ESQUEMA'
  | 'HMM_CONTEO_ESTADOS_INVALIDO'
  | 'HMM_CONTEO_SIMBOLOS_INVALIDO'
  | 'HMM_ID_ESTADO_INVALIDO'
  | 'HMM_ID_ESTADO_DUPLICADO'
  | 'HMM_ID_SIMBOLO_INVALIDO'
  | 'HMM_ID_SIMBOLO_DUPLICADO'
  | 'HMM_DIMENSION_PI_INVALIDA'
  | 'HMM_PROBABILIDAD_PI_FUERA_DE_RANGO'
  | 'HMM_SUMA_PI_INVALIDA'
  | 'HMM_DIMENSION_A_INVALIDA'
  | 'HMM_PROBABILIDAD_A_FUERA_DE_RANGO'
  | 'HMM_SUMA_FILA_A_INVALIDA'
  | 'HMM_DIMENSION_B_INVALIDA'
  | 'HMM_PROBABILIDAD_B_FUERA_DE_RANGO'
  | 'HMM_SUMA_FILA_B_INVALIDA'
  | 'HMM_SECUENCIA_LONGITUD_INVALIDA'
  | 'HMM_OBSERVACION_DESCONOCIDA'
  | 'HMM_PARAMETROS_BAUM_WELCH_INVALIDOS';

export type ProblemaValidacionHmm = ProblemaValidacion<CodigoErrorValidacionHmm>;

export interface ResultadoEnumeracionHmm {
  readonly secuenciaObservaciones: readonly string[];
  readonly probabilidadTotal: number;
  readonly mejorSecuenciaIds: readonly string[];
  readonly mejorProbabilidad: number;
  readonly rutasEnumeradas: number;
}

export interface CeldaForward {
  readonly indiceEstado: number;
  readonly idEstado: string;
  readonly sumaTransicion: number | null;
  readonly probabilidadEmision: number;
  readonly valor: number;
  readonly valorEscalado: number;
  readonly textoCalculo: string;
}

export interface PasoTiempoForward {
  readonly t: number;
  readonly idObservacion: string;
  readonly indiceObservacion: number;
  readonly esInicializacion: boolean;
  readonly celdas: readonly CeldaForward[];
  readonly factorEscala: number;
  readonly sumaDirecta: number;
  readonly latexPaso: string;
}

export interface TrazaForwardHmm {
  readonly observaciones: readonly string[];
  readonly indicesObservaciones: readonly number[];
  readonly pasos: readonly PasoTiempoForward[];
  readonly probabilidad: number;
  readonly logProbabilidad: number;
  readonly esSecuenciaImposible: boolean;
  readonly huboUnderflowDirecto: boolean;
}

export interface CeldaBackward {
  readonly indiceEstado: number;
  readonly idEstado: string;
  readonly valor: number;
  readonly valorEscalado: number;
  readonly textoCalculo: string;
}

export interface PasoTiempoBackward {
  readonly t: number;
  readonly idObservacion: string;
  readonly indiceObservacion: number;
  readonly esInicializacion: boolean;
  readonly celdas: readonly CeldaBackward[];
  readonly latexPaso: string;
}

export interface TrazaBackwardHmm {
  readonly observaciones: readonly string[];
  readonly pasos: readonly PasoTiempoBackward[];
  readonly probabilidad: number;
  readonly huboUnderflowDirecto: boolean;
}

export interface VerificacionEvaluacionHmm {
  readonly diferenciaForwardBackward: number;
  readonly coincideForwardBackward: boolean;
  readonly verdadFundamental?: {
    readonly verificado: boolean;
    readonly diferenciaAbsoluta: number;
    readonly rutasEnumeradas: number;
    readonly probabilidadEnumeracion: number;
  };
}

export interface TrazaEvaluacionHmm {
  readonly decisionAlgoritmo: DecisionAlgoritmo;
  readonly modelo: ModeloHMM;
  readonly forward: TrazaForwardHmm;
  readonly backward: TrazaBackwardHmm;
  readonly probabilidad: number;
  readonly logProbabilidad: number;
  readonly esSecuenciaImposible: boolean;
  readonly verificacion: VerificacionEvaluacionHmm;
}

export type ResultadoEvaluacionHmm = Resultado<
  TrazaEvaluacionHmm,
  readonly ProblemaValidacionHmm[]
>;

export interface OpcionesViterbi {
  readonly usarLogaritmo?: boolean;
}

export interface CandidatoTransicionViterbi {
  readonly indiceOrigen: number;
  readonly idEstadoOrigen: string;
  readonly deltaPrevio: number;
  readonly aij: number;
  readonly producto: number;
  readonly logProducto: number;
}

export interface CeldaViterbi {
  readonly indiceEstado: number;
  readonly idEstado: string;
  readonly delta: number;
  readonly logDelta: number;
  readonly indicePrevio: number | null;
  readonly idEstadoPrevio: string | null;
  readonly indicePrevioRabiner: number;
  readonly maximoTransicion: number | null;
  readonly probabilidadEmision: number;
  readonly candidatos: readonly CandidatoTransicionViterbi[];
  readonly textoCalculo: string;
}

export interface PasoTiempoViterbi {
  readonly t: number;
  readonly idObservacion: string;
  readonly indiceObservacion: number;
  readonly esInicializacion: boolean;
  readonly celdas: readonly CeldaViterbi[];
  readonly latexPaso: string;
}

export interface PasoBacktrackingViterbi {
  readonly t: number;
  readonly idObservacion: string;
  readonly indiceEstado: number;
  readonly idEstado: string;
  readonly nombreEstado: string;
  readonly delta: number;
  readonly logDelta: number;
  readonly indiceSiguienteElegido: number | null;
  readonly idEstadoSiguienteElegido: string | null;
}

export interface TrazaViterbiHmm {
  readonly decisionAlgoritmo: DecisionAlgoritmo;
  readonly modelo: ModeloHMM;
  readonly observaciones: readonly string[];
  readonly usoLogaritmo: boolean;
  readonly pasos: readonly PasoTiempoViterbi[];
  readonly pasosBacktracking: readonly PasoBacktrackingViterbi[];
  readonly secuenciaOptima: {
    readonly ids: readonly string[];
    readonly indices: readonly number[];
    readonly indicesRabiner: readonly number[];
    readonly nombres: readonly string[];
  };
  readonly probabilidadOptima: number;
  readonly logProbabilidadOptima: number;
  readonly probabilidadCondicionalOptima: number;
  readonly esSecuenciaImposible: boolean;
  readonly verificacion?: {
    readonly verificado: boolean;
    readonly rutasEnumeradas: number;
    readonly mejorSecuenciaEnumeracion: readonly string[];
    readonly mejorProbabilidadEnumeracion: number;
    readonly diferenciaAbsoluta: number;
  };
}

export type ResultadoViterbiHmm = Resultado<
  TrazaViterbiHmm,
  readonly ProblemaValidacionHmm[]
>;

export interface ConfiguracionBaumWelch {
  readonly maxIteraciones?: number;
  readonly tolerancia?: number;
}

export interface PuntoConvergenciaBaumWelch {
  readonly iteracion: number;
  readonly probabilidad: number;
  readonly logProbabilidad: number;
  readonly deltaLogProbabilidad: number | null;
}

export interface TrazaIteracionBaumWelch {
  readonly iteracion: number;
  readonly modeloPrevio: ModeloHMM;
  readonly modeloActualizado: ModeloHMM;
  readonly forward: TrazaForwardHmm;
  readonly backward: TrazaBackwardHmm;
  readonly gamma: readonly (readonly number[])[];
  readonly xi: readonly (readonly (readonly number[])[])[];
  readonly sumasGammaT1aTMinus1: readonly number[];
  readonly sumasGammaT1aT: readonly number[];
  readonly logProbabilidadPrevia: number;
  readonly logProbabilidadNueva: number;
  readonly probabilidadPrevia: number;
  readonly probabilidadNueva: number;
  readonly deltaLogProbabilidad: number;
  readonly latexPaso: string;
}

export type MotivoParadaBaumWelch =
  | 'convergencia-tolerancia'
  | 'maximo-iteraciones'
  | 'verosimilitud-inicial-nula';

export interface TrazaBaumWelchHmm {
  readonly decisionAlgoritmo: DecisionAlgoritmo;
  readonly modeloInicial: ModeloHMM;
  readonly modeloAprendido: ModeloHMM;
  readonly observaciones: readonly string[];
  readonly configuracion: {
    readonly maxIteraciones: number;
    readonly tolerancia: number;
  };
  readonly iteraciones: readonly TrazaIteracionBaumWelch[];
  readonly historialVerosimilitud: readonly PuntoConvergenciaBaumWelch[];
  readonly convergio: boolean;
  readonly motivoParada: MotivoParadaBaumWelch;
  readonly esMonotona: boolean;
}

export type ResultadoBaumWelchHmm = Resultado<
  TrazaBaumWelchHmm,
  readonly ProblemaValidacionHmm[]
>;
