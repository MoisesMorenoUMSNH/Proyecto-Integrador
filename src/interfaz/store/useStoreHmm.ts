import { create } from 'zustand';
import {
  DEFAULT_MAX_ITERACIONES_BAUM_WELCH,
  DEFAULT_TOLERANCIA_BAUM_WELCH,
  MAX_ESTADOS_HMM,
  MAX_OBSERVACIONES_HMM,
  MAX_SIMBOLOS_HMM,
  MIN_ESTADOS_HMM,
  MIN_SIMBOLOS_HMM,
  ejecutarBaumWelch,
  ejecutarEvaluacionHmm,
  ejecutarViterbi,
  normalizarVectorProbabilidad,
  validarModeloHmm,
  validarSecuenciaObservaciones,
  type EstadoOcultoHMM,
  type ModeloHMM,
  type ProblemaValidacionHmm,
  type TipoProblemaHmm,
  type TrazaBaumWelchHmm,
  type TrazaEvaluacionHmm,
  type TrazaViterbiHmm,
} from '../../nucleo';
import { CATALOGO_EJEMPLOS_HMM } from '../catalogoEjemplos';
import { calcularDisenoCircularHmm } from '../hmm/autoDisenoHmm';

interface NotificacionLienzoHmm {
  readonly tipo: 'error' | 'info' | 'exito';
  readonly mensaje: string;
}

interface ResultadoAccionHmm {
  readonly exito: boolean;
  readonly mensaje?: string;
}

const REGEX_ID_HMM = /^[A-Za-z0-9_.-]+$/;

function crearEstadoInicialDesdeModelo(
  modelo: ModeloHMM,
  idEjemploActivo: string | null,
): Pick<
  EstadoStoreHmm,
  | 'modelo'
  | 'idEjemploActivo'
  | 'problemasModelo'
  | 'problemasSecuencia'
  | 'idEstadoSeleccionado'
  | 'observaciones'
  | 'idSecuenciaPredefinidaActiva'
  | 'trazaEvaluacion'
  | 'trazaViterbi'
  | 'trazaBaumWelch'
  | 'erroresEjecucion'
> {
  const primeraSeq = modelo.secuenciasPredefinidas?.[0];
  const observaciones = primeraSeq
    ? [...primeraSeq.observaciones]
    : modelo.simbolos[0]
      ? [modelo.simbolos[0].id]
      : [];

  const problemasModelo = validarModeloHmm(modelo);
  const problemasSecuencia = validarSecuenciaObservaciones(modelo, observaciones);

  let trazaEvaluacion: TrazaEvaluacionHmm | null = null;
  let trazaViterbi: TrazaViterbiHmm | null = null;

  if (problemasModelo.length === 0 && problemasSecuencia.length === 0) {
    const resEv = ejecutarEvaluacionHmm(modelo, observaciones);
    if (resEv.exito) trazaEvaluacion = resEv.valor;
    const resVit = ejecutarViterbi(modelo, observaciones);
    if (resVit.exito) trazaViterbi = resVit.valor;
  }

  return {
    modelo,
    idEjemploActivo,
    problemasModelo,
    problemasSecuencia,
    idEstadoSeleccionado: modelo.estados[0]?.id ?? null,
    observaciones,
    idSecuenciaPredefinidaActiva: primeraSeq?.id ?? '',
    trazaEvaluacion,
    trazaViterbi,
    trazaBaumWelch: null,
    erroresEjecucion: [],
  };
}

function estadoTrasCambioModelo(
  nuevoModelo: ModeloHMM,
  observaciones?: readonly string[],
) {
  return {
    modelo: nuevoModelo,
    idEjemploActivo: null,
    problemasModelo: validarModeloHmm(nuevoModelo),
    ...(observaciones !== undefined
      ? {
          observaciones: [...observaciones],
          idSecuenciaPredefinidaActiva: '',
          problemasSecuencia: validarSecuenciaObservaciones(
            nuevoModelo,
            observaciones,
          ),
        }
      : {}),
    trazaEvaluacion: null,
    trazaViterbi: null,
    trazaBaumWelch: null,
  };
}

function estadoTrasCambioSecuencia(
  modelo: ModeloHMM,
  observaciones: readonly string[],
  idPredefinida: string = '',
) {
  return {
    observaciones: [...observaciones],
    idSecuenciaPredefinidaActiva: idPredefinida,
    problemasSecuencia: validarSecuenciaObservaciones(modelo, observaciones),
    trazaEvaluacion: null,
    trazaViterbi: null,
    trazaBaumWelch: null,
  };
}

interface EstadoStoreHmm {
  readonly modelo: ModeloHMM;
  readonly idEjemploActivo: string | null;
  readonly problemasModelo: readonly ProblemaValidacionHmm[];
  readonly problemasSecuencia: readonly ProblemaValidacionHmm[];
  readonly idEstadoSeleccionado: string | null;
  readonly observaciones: readonly string[];
  readonly idSecuenciaPredefinidaActiva: string;
  readonly ocultarTransicionesNulas: boolean;
  readonly usarLogaritmoViterbi: boolean;
  readonly maxIteracionesBaumWelch: number;
  readonly toleranciaBaumWelch: number;
  readonly trazaEvaluacion: TrazaEvaluacionHmm | null;
  readonly trazaViterbi: TrazaViterbiHmm | null;
  readonly trazaBaumWelch: TrazaBaumWelchHmm | null;
  readonly erroresEjecucion: readonly ProblemaValidacionHmm[];
  readonly mostrarVistaReporte: boolean;
  readonly mostrarModalTraza: boolean;
  readonly notificacionLienzo: NotificacionLienzoHmm | null;
  readonly contadorAjusteVista: number;

  crearNuevoHmm: () => void;
  cargarEjemploGaleriaHmm: (idEjemplo: string) => TipoProblemaHmm | null;
  cargarModeloHmmImportado: (modelo: ModeloHMM, nombreArchivo?: string) => TipoProblemaHmm;
  actualizarMetadatosHmm: (cambios: { readonly titulo?: string }) => void;
  autoOrganizarCircular: () => void;
  seleccionarEstado: (idEstado: string | null) => void;
  agregarEstado: () => ResultadoAccionHmm;
  eliminarEstado: (idEstado: string) => ResultadoAccionHmm;
  actualizarDatosEstado: (
    idEstado: string,
    cambios: { readonly nombre?: string },
  ) => void;
  actualizarPosicionEstado: (
    idEstado: string,
    posicion: { readonly x: number; readonly y: number },
  ) => void;
  agregarSimbolo: (idCrudo: string, nombreCrudo?: string) => ResultadoAccionHmm;
  eliminarSimbolo: (idSimbolo: string) => ResultadoAccionHmm;
  actualizarCeldaPi: (indice: number, valor: number) => void;
  normalizarPi: () => void;
  actualizarCeldaA: (fila: number, col: number, valor: number) => void;
  normalizarFilaA: (fila: number) => void;
  actualizarCeldaB: (fila: number, col: number, valor: number) => void;
  normalizarFilaB: (fila: number) => void;
  agregarObservacionFinal: (idSimbolo: string) => void;
  eliminarObservacionEn: (indice: number) => void;
  establecerSecuenciaObservaciones: (observaciones: readonly string[]) => void;
  cargarSecuenciaPredefinida: (idSecuencia: string) => void;
  ejecutarProblemaHmm: (tipoProblema: TipoProblemaHmm) => boolean;
  aplicarParametrosAprendidos: () => boolean;
  establecerOcultarTransicionesNulas: (ocultar: boolean) => void;
  establecerUsarLogaritmoViterbi: (usar: boolean) => void;
  establecerMaxIteracionesBaumWelch: (max: number) => void;
  establecerToleranciaBaumWelch: (tol: number) => void;
  establecerMostrarModalTraza: (mostrar: boolean) => void;
  establecerMostrarVistaReporte: (mostrar: boolean) => void;
  establecerNotificacionLienzo: (notificacion: NotificacionLienzoHmm | null) => void;
}

const ejemploInicial = CATALOGO_EJEMPLOS_HMM[0]!;
const derivadoInicial = crearEstadoInicialDesdeModelo(
  ejemploInicial.modelo,
  ejemploInicial.id,
);

export const useStoreHmm = create<EstadoStoreHmm>((set, get) => ({
  ...derivadoInicial,
  ocultarTransicionesNulas: true,
  usarLogaritmoViterbi: false,
  maxIteracionesBaumWelch: DEFAULT_MAX_ITERACIONES_BAUM_WELCH,
  toleranciaBaumWelch: DEFAULT_TOLERANCIA_BAUM_WELCH,
  mostrarVistaReporte: false,
  mostrarModalTraza: false,
  notificacionLienzo: null,
  contadorAjusteVista: 1,

  crearNuevoHmm: () => {
    const nuevoModelo: ModeloHMM = {
      tipoModelo: 'hmm',
      versionEsquema: '1.0',
      metadatos: {
        id: 'nuevo-modelo-hmm',
        titulo: 'Nuevo HMM',
        dominio: 'Personalizado',
      },
      estados: [
        { id: 'S1', nombre: 'Estado 1', posicion: { x: 140, y: 190 } },
        { id: 'S2', nombre: 'Estado 2', posicion: { x: 460, y: 190 } },
      ],
      simbolos: [
        { id: 'O1', nombre: 'Observación 1' },
        { id: 'O2', nombre: 'Observación 2' },
      ],
      pi: [0.5, 0.5],
      A: [
        [0.5, 0.5],
        [0.5, 0.5],
      ],
      B: [
        [0.5, 0.5],
        [0.5, 0.5],
      ],
    };

    const derivado = crearEstadoInicialDesdeModelo(nuevoModelo, null);
    set((s) => ({
      ...derivado,
      observaciones: ['O1', 'O2'],
      problemasSecuencia: validarSecuenciaObservaciones(nuevoModelo, ['O1', 'O2']),
      mostrarVistaReporte: false,
      mostrarModalTraza: false,
      contadorAjusteVista: s.contadorAjusteVista + 1,
      notificacionLienzo: {
        tipo: 'info',
        mensaje: 'Nuevo HMM creado.',
      },
    }));
  },

  cargarEjemploGaleriaHmm: (idEjemplo) => {
    const encontrado = CATALOGO_EJEMPLOS_HMM.find((item) => item.id === idEjemplo);
    if (!encontrado) return null;

    const derivado = crearEstadoInicialDesdeModelo(encontrado.modelo, encontrado.id);
    const problemaSugerido =
      encontrado.modelo.secuenciasPredefinidas?.[0]?.problemaSugerido ?? 'evaluacion-hmm';

    set((s) => ({
      ...derivado,
      mostrarVistaReporte: false,
      mostrarModalTraza: false,
      contadorAjusteVista: s.contadorAjusteVista + 1,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: `Cargado: ${encontrado.modelo.metadatos.titulo}`,
      },
    }));

    return problemaSugerido;
  },

  cargarModeloHmmImportado: (modelo, nombreArchivo) => {
    const derivado = crearEstadoInicialDesdeModelo(modelo, null);
    const problemaSugerido =
      modelo.secuenciasPredefinidas?.[0]?.problemaSugerido ?? 'evaluacion-hmm';

    set((s) => ({
      ...derivado,
      mostrarVistaReporte: false,
      mostrarModalTraza: false,
      contadorAjusteVista: s.contadorAjusteVista + 1,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: `HMM importado${nombreArchivo ? ` (${nombreArchivo})` : ''}: ${modelo.metadatos.titulo}`,
      },
    }));

    return problemaSugerido;
  },

  actualizarMetadatosHmm: (cambios) => {
    set((s) => ({
      idEjemploActivo: null,
      modelo: {
        ...s.modelo,
        metadatos: {
          ...s.modelo.metadatos,
          titulo:
            cambios.titulo && cambios.titulo.length > 0
              ? cambios.titulo
              : s.modelo.metadatos.titulo,
        },
      },
    }));
  },

  autoOrganizarCircular: () => {
    const estado = get();
    if (estado.modelo.estados.length === 0) return;
    const coords = calcularDisenoCircularHmm(estado.modelo.estados);
    set((s) => ({
      modelo: {
        ...s.modelo,
        estados: s.modelo.estados.map((e) => ({
          ...e,
          posicion: coords[e.id] ?? e.posicion,
        })),
      },
      contadorAjusteVista: s.contadorAjusteVista + 1,
    }));
  },

  seleccionarEstado: (idEstado) => {
    set({ idEstadoSeleccionado: idEstado });
  },

  agregarEstado: () => {
    const s = get();
    const nActual = s.modelo.estados.length;
    if (nActual >= MAX_ESTADOS_HMM) {
      return {
        exito: false,
        mensaje: `Máximo permitido: ${MAX_ESTADOS_HMM} estados ocultos.`,
      };
    }

    const ids = new Set(s.modelo.estados.map((e) => e.id));
    let k = nActual + 1;
    let nuevoId = `S${k}`;
    while (ids.has(nuevoId)) {
      k += 1;
      nuevoId = `S${k}`;
    }

    const nuevoEstado: EstadoOcultoHMM = {
      id: nuevoId,
      nombre: `Estado ${k}`,
      posicion: { x: 240, y: 200 },
    };

    const nuevosEstados = [...s.modelo.estados, nuevoEstado];
    const coords = calcularDisenoCircularHmm(nuevosEstados);
    const estadosPosicionados = nuevosEstados.map((e) =>
      e.id === nuevoId ? { ...e, posicion: coords[nuevoId] ?? e.posicion } : e,
    );

    const nNuevo = nActual + 1;
    const mActual = s.modelo.simbolos.length;
    const nuevoModelo: ModeloHMM = {
      ...s.modelo,
      estados: estadosPosicionados,
      pi: [...s.modelo.pi, 0],
      A: [
        ...s.modelo.A.map((fila) => [...fila, 0]),
        Array.from({ length: nNuevo }, () => 1 / nNuevo),
      ],
      B: [
        ...s.modelo.B.map((fila) => [...fila]),
        Array.from({ length: mActual }, () => 1 / mActual),
      ],
    };

    set({
      ...estadoTrasCambioModelo(nuevoModelo),
      idEstadoSeleccionado: nuevoId,
    });

    return { exito: true };
  },

  eliminarEstado: (idEstado) => {
    const s = get();
    if (s.modelo.estados.length <= MIN_ESTADOS_HMM) {
      return {
        exito: false,
        mensaje: `El HMM requiere al menos ${MIN_ESTADOS_HMM} estados.`,
      };
    }

    const idxEliminar = s.modelo.estados.findIndex((e) => e.id === idEstado);
    if (idxEliminar === -1) {
      return { exito: false, mensaje: `No existe el estado "${idEstado}".` };
    }

    const nuevosEstados = s.modelo.estados.filter((_, i) => i !== idxEliminar);
    const nuevoModelo: ModeloHMM = {
      ...s.modelo,
      estados: nuevosEstados,
      pi: normalizarVectorProbabilidad(
        s.modelo.pi.filter((_, i) => i !== idxEliminar),
      ),
      A: s.modelo.A
        .filter((_, i) => i !== idxEliminar)
        .map((fila) =>
          normalizarVectorProbabilidad(fila.filter((_, j) => j !== idxEliminar)),
        ),
      B: s.modelo.B.filter((_, i) => i !== idxEliminar).map((fila) => [...fila]),
    };

    set({
      ...estadoTrasCambioModelo(nuevoModelo),
      idEstadoSeleccionado:
        s.idEstadoSeleccionado === idEstado
          ? (nuevosEstados[0]?.id ?? null)
          : s.idEstadoSeleccionado,
    });

    return { exito: true };
  },

  actualizarDatosEstado: (idEstado, cambios) => {
    set((s) => ({
      idEjemploActivo: null,
      modelo: {
        ...s.modelo,
        estados: s.modelo.estados.map((e) =>
          e.id === idEstado
            ? {
                ...e,
                nombre:
                  cambios.nombre && cambios.nombre.length > 0
                    ? cambios.nombre
                    : e.id,
              }
            : e,
        ),
      },
    }));
  },

  actualizarPosicionEstado: (idEstado, posicion) => {
    set((s) => ({
      modelo: {
        ...s.modelo,
        estados: s.modelo.estados.map((e) =>
          e.id === idEstado
            ? {
                ...e,
                posicion: { x: Math.round(posicion.x), y: Math.round(posicion.y) },
              }
            : e,
        ),
      },
    }));
  },

  agregarSimbolo: (idCrudo, nombreCrudo) => {
    const s = get();
    if (s.modelo.simbolos.length >= MAX_SIMBOLOS_HMM) {
      return {
        exito: false,
        mensaje: `Máximo permitido: ${MAX_SIMBOLOS_HMM} símbolos.`,
      };
    }

    const idLimpio = idCrudo.trim();
    if (!idLimpio || !REGEX_ID_HMM.test(idLimpio)) {
      return {
        exito: false,
        mensaje: 'Usa solo letras, números, punto, guion o guion bajo.',
      };
    }
    if (s.modelo.simbolos.some((sym) => sym.id === idLimpio)) {
      return {
        exito: false,
        mensaje: `Ya existe el símbolo "${idLimpio}".`,
      };
    }

    const nombre = nombreCrudo?.trim() || idLimpio;
    const nuevoModelo: ModeloHMM = {
      ...s.modelo,
      simbolos: [...s.modelo.simbolos, { id: idLimpio, nombre }],
      B: s.modelo.B.map((fila) => [...fila, 0]),
    };

    set(estadoTrasCambioModelo(nuevoModelo, s.observaciones));
    return { exito: true };
  },

  eliminarSimbolo: (idSimbolo) => {
    const s = get();
    if (s.modelo.simbolos.length <= MIN_SIMBOLOS_HMM) {
      return {
        exito: false,
        mensaje: `El HMM requiere al menos ${MIN_SIMBOLOS_HMM} símbolos.`,
      };
    }

    const idxSimbolo = s.modelo.simbolos.findIndex((sym) => sym.id === idSimbolo);
    if (idxSimbolo === -1) {
      return { exito: false, mensaje: `No existe el símbolo "${idSimbolo}".` };
    }

    const nuevosSimbolos = s.modelo.simbolos.filter((_, i) => i !== idxSimbolo);
    const simboloReemplazo = nuevosSimbolos[0]!.id;
    const nuevasObs = s.observaciones.map((o) =>
      o === idSimbolo ? simboloReemplazo : o,
    );

    const nuevoModelo: ModeloHMM = {
      ...s.modelo,
      simbolos: nuevosSimbolos,
      B: s.modelo.B.map((fila) =>
        normalizarVectorProbabilidad(fila.filter((_, j) => j !== idxSimbolo)),
      ),
    };

    set(estadoTrasCambioModelo(nuevoModelo, nuevasObs));
    return { exito: true };
  },

  actualizarCeldaPi: (indice, valor) => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        pi: s.modelo.pi.map((v, i) => (i === indice ? valor : v)),
      }),
    );
  },

  normalizarPi: () => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        pi: normalizarVectorProbabilidad(s.modelo.pi),
      }),
    );
  },

  actualizarCeldaA: (fila, col, valor) => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        A: s.modelo.A.map((f, i) =>
          i === fila ? f.map((v, j) => (j === col ? valor : v)) : f,
        ),
      }),
    );
  },

  normalizarFilaA: (fila) => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        A: s.modelo.A.map((f, i) =>
          i === fila ? normalizarVectorProbabilidad(f) : f,
        ),
      }),
    );
  },

  actualizarCeldaB: (fila, col, valor) => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        B: s.modelo.B.map((f, i) =>
          i === fila ? f.map((v, j) => (j === col ? valor : v)) : f,
        ),
      }),
    );
  },

  normalizarFilaB: (fila) => {
    set((s) =>
      estadoTrasCambioModelo({
        ...s.modelo,
        B: s.modelo.B.map((f, i) =>
          i === fila ? normalizarVectorProbabilidad(f) : f,
        ),
      }),
    );
  },

  agregarObservacionFinal: (idSimbolo) => {
    set((s) => {
      if (s.observaciones.length >= MAX_OBSERVACIONES_HMM) return s;
      return estadoTrasCambioSecuencia(s.modelo, [...s.observaciones, idSimbolo]);
    });
  },

  eliminarObservacionEn: (indice) => {
    set((s) =>
      estadoTrasCambioSecuencia(
        s.modelo,
        s.observaciones.filter((_, i) => i !== indice),
      ),
    );
  },

  establecerSecuenciaObservaciones: (observaciones) => {
    set((s) => estadoTrasCambioSecuencia(s.modelo, observaciones));
  },

  cargarSecuenciaPredefinida: (idSecuencia) => {
    const s = get();
    const encontrada = s.modelo.secuenciasPredefinidas?.find(
      (seq) => seq.id === idSecuencia,
    );
    if (!encontrada) return;
    set(
      estadoTrasCambioSecuencia(s.modelo, encontrada.observaciones, encontrada.id),
    );
  },

  ejecutarProblemaHmm: (tipoProblema) => {
    const s = get();
    if (tipoProblema === 'evaluacion-hmm') {
      const res = ejecutarEvaluacionHmm(s.modelo, s.observaciones);
      if (!res.exito) {
        set({ erroresEjecucion: res.errores, trazaEvaluacion: null });
        return false;
      }
      set({ trazaEvaluacion: res.valor, erroresEjecucion: [] });
      return true;
    }

    if (tipoProblema === 'decodificacion-hmm') {
      const res = ejecutarViterbi(s.modelo, s.observaciones, {
        usarLogaritmo: s.usarLogaritmoViterbi,
      });
      if (!res.exito) {
        set({ erroresEjecucion: res.errores, trazaViterbi: null });
        return false;
      }
      set({ trazaViterbi: res.valor, erroresEjecucion: [] });
      return true;
    }

    const res = ejecutarBaumWelch(s.modelo, s.observaciones, {
      maxIteraciones: s.maxIteracionesBaumWelch,
      tolerancia: s.toleranciaBaumWelch,
    });
    if (!res.exito) {
      set({ erroresEjecucion: res.errores, trazaBaumWelch: null });
      return false;
    }
    set({ trazaBaumWelch: res.valor, erroresEjecucion: [] });
    return true;
  },

  aplicarParametrosAprendidos: () => {
    const s = get();
    if (!s.trazaBaumWelch) return false;
    const aprendido = s.trazaBaumWelch.modeloAprendido;
    set({
      modelo: aprendido,
      idEjemploActivo: null,
      problemasModelo: validarModeloHmm(aprendido),
      problemasSecuencia: validarSecuenciaObservaciones(aprendido, s.observaciones),
      trazaEvaluacion: null,
      trazaViterbi: null,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: 'Parámetros aprendidos λ* aplicados al modelo activo.',
      },
    });
    return true;
  },

  establecerOcultarTransicionesNulas: (ocultar) => {
    set({ ocultarTransicionesNulas: ocultar });
  },

  establecerUsarLogaritmoViterbi: (usar) => {
    set({ usarLogaritmoViterbi: usar });
  },

  establecerMaxIteracionesBaumWelch: (max) => {
    set({ maxIteracionesBaumWelch: max });
  },

  establecerToleranciaBaumWelch: (tol) => {
    set({ toleranciaBaumWelch: tol });
  },

  establecerMostrarModalTraza: (mostrar) => {
    set({ mostrarModalTraza: mostrar });
  },

  establecerMostrarVistaReporte: (mostrar) => {
    set({ mostrarVistaReporte: mostrar });
  },

  establecerNotificacionLienzo: (notificacion) => {
    set({ notificacionLienzo: notificacion });
  },
}));
