import { create } from 'zustand';
import {
  ESTADOS_BINARIOS_CANONICOS,
  MAX_NODOS_RED,
  actualizarCptNodo,
  autocompletarFilaBinaria,
  crearCptUniforme,
  ejecutarEliminacionVariables,
  normalizarDistribucionFila,
  obtenerDominiosPadres,
  parsearRedJson,
  podarNodosIrrelevantes,
  puedeAgregarArista,
  redimensionarCptNodo,
  validarRedBayesiana,
  type AsignacionVariables,
  type EstrategiaEliminacion,
  type FilaCPT,
  type IdNodo,
  type NodoBayes,
  type ProblemaValidacion,
  type RedBayesiana,
  type TrazaEliminacionVariables,
  type ValorEstado,
} from '../../nucleo';
import {
  calcularAutoDiseno,
  type CoordenadaLienzo,
} from '../autoDiseno';
import { CATALOGO_EJEMPLOS } from '../catalogoEjemplos';

interface NotificacionLienzo {
  readonly tipo: 'error' | 'info' | 'exito';
  readonly mensaje: string;
  readonly rutaCiclo?: readonly IdNodo[];
}

interface ResultadoAccionEdicion {
  readonly exito: boolean;
  readonly mensaje?: string;
}

function sincronizarOrdenManual(
  red: RedBayesiana,
  variablesConsulta: readonly IdNodo[],
  evidencia: AsignacionVariables,
  ordenPrevio: readonly IdNodo[],
): IdNodo[] {
  if (variablesConsulta.length === 0) {
    return [];
  }
  const poda = podarNodosIrrelevantes(red, variablesConsulta, evidencia);
  const ocultasActivas = poda.variablesOcultasActivas;
  const conjuntoActivas = new Set(ocultasActivas);

  const conservadas = ordenPrevio.filter((id) => conjuntoActivas.has(id));
  const conjuntoConservadas = new Set(conservadas);
  const faltantes = ocultasActivas.filter((id) => !conjuntoConservadas.has(id));

  return [...conservadas, ...faltantes];
}

function prepararEstadoDesdeRed(
  red: RedBayesiana,
  idEjemploActivo: string | null,
): Pick<
  EstadoStoreRed,
  | 'red'
  | 'idEjemploActivo'
  | 'problemasValidacion'
  | 'idNodoSeleccionado'
  | 'idNodoMantaResaltada'
  | 'variablesConsulta'
  | 'evidencia'
  | 'estrategiaEliminacion'
  | 'ordenManual'
  | 'idConsultaPredefinidaSeleccionada'
  | 'trazaActiva'
> {
  const problemasValidacion = validarRedBayesiana(red);
  const primeraPredefinida = red.consultasPredefinidas?.[0];

  let variablesConsulta: readonly IdNodo[] = [];
  let evidencia: Readonly<Record<IdNodo, ValorEstado>> = {};
  let estrategiaEliminacion: EstrategiaEliminacion = 'minimo-relleno';
  let ordenSugerido: readonly IdNodo[] = [];
  let idConsultaPredefinidaSeleccionada = '';

  if (primeraPredefinida) {
    variablesConsulta = [...primeraPredefinida.variablesConsulta];
    evidencia = { ...primeraPredefinida.evidencia };
    idConsultaPredefinidaSeleccionada = primeraPredefinida.id;
    if (
      primeraPredefinida.ordenSugerido &&
      primeraPredefinida.ordenSugerido.length > 0
    ) {
      estrategiaEliminacion = 'manual';
      ordenSugerido = [...primeraPredefinida.ordenSugerido];
    }
  } else if (red.nodos.length > 0) {
    const ultimoNodo = red.nodos[red.nodos.length - 1]!;
    variablesConsulta = [ultimoNodo.id];
  }

  const ordenManual = sincronizarOrdenManual(
    red,
    variablesConsulta,
    evidencia,
    ordenSugerido,
  );

  let trazaActiva: TrazaEliminacionVariables | null = null;

  if (problemasValidacion.length === 0 && variablesConsulta.length > 0) {
    const ejecucion = ejecutarEliminacionVariables(red, {
      variablesConsulta,
      evidencia,
      estrategia: estrategiaEliminacion,
      ...(estrategiaEliminacion === 'manual' ? { ordenManual } : {}),
    });
    if (ejecucion.exito) {
      trazaActiva = ejecucion.traza;
    }
  }

  return {
    red,
    idEjemploActivo,
    problemasValidacion,
    idNodoSeleccionado: red.nodos[0]?.id ?? null,
    idNodoMantaResaltada: null,
    variablesConsulta,
    evidencia,
    estrategiaEliminacion,
    ordenManual,
    idConsultaPredefinidaSeleccionada,
    trazaActiva,
  };
}

interface EstadoStoreRed {
  readonly red: RedBayesiana;
  readonly idEjemploActivo: string | null;
  readonly problemasValidacion: readonly ProblemaValidacion[];
  readonly notificacionLienzo: NotificacionLienzo | null;
  readonly idNodoSeleccionado: IdNodo | null;
  readonly idNodoMantaResaltada: IdNodo | null;

  readonly variablesConsulta: readonly IdNodo[];
  readonly evidencia: Readonly<Record<IdNodo, ValorEstado>>;
  readonly estrategiaEliminacion: EstrategiaEliminacion;
  readonly ordenManual: readonly IdNodo[];
  readonly idConsultaPredefinidaSeleccionada: string;

  readonly trazaActiva: TrazaEliminacionVariables | null;

  readonly mostrarVistaReporte: boolean;
  readonly contadorAjusteVista: number;

  crearNuevaRed: () => void;
  cargarEjemploGaleria: (idEjemplo: string) => void;
  importarTextoJson: (textoJson: string, nombreArchivo?: string) => boolean;
  establecerNotificacionLienzo: (notificacion: NotificacionLienzo | null) => void;
  autoOrganizarDiseno: () => void;

  seleccionarNodo: (idNodo: IdNodo | null) => void;
  alternarResaltadoMantaMarkov: (idNodo: IdNodo | null) => void;

  agregarNodo: (posicion?: CoordenadaLienzo) => IdNodo | null;
  eliminarNodo: (idNodo: IdNodo) => void;
  actualizarPosicionNodo: (idNodo: IdNodo, posicion: CoordenadaLienzo) => void;
  conectarArista: (idOrigen: IdNodo, idDestino: IdNodo) => boolean;
  alternarPadreNodo: (idNodoHijo: IdNodo, idPadre: IdNodo) => boolean;
  actualizarDatosNodo: (
    idNodo: IdNodo,
    cambios: { readonly nombre?: string; readonly descripcion?: string },
  ) => void;
  actualizarEstadosNodo: (
    idNodo: IdNodo,
    nuevosEstadosCrudos: readonly string[],
    etiquetasEstados?: Readonly<Record<ValorEstado, string>>,
  ) => ResultadoAccionEdicion;
  actualizarProbabilidadCeldaCpt: (
    idNodo: IdNodo,
    indiceFila: number,
    estadoEditado: ValorEstado,
    nuevoValor: number,
    autocompletarBinario?: boolean,
  ) => void;
  normalizarFilaCpt: (idNodo: IdNodo, indiceFila: number) => void;

  establecerRolVariableConsulta: (
    idNodo: IdNodo,
    rol: 'oculta' | 'consulta' | 'evidencia',
    valorEvidencia?: ValorEstado,
  ) => void;
  limpiarConsultaYEvidencia: () => void;
  cargarConsultaPredefinida: (idConsulta?: string) => void;
  establecerEstrategiaEliminacion: (estrategia: EstrategiaEliminacion) => void;
  ejecutarInferenciaActual: () => boolean;
  establecerMostrarVistaReporte: (mostrar: boolean) => void;
}

const ejemploInicial = CATALOGO_EJEMPLOS[0]!;
const estadoInicialDerivado = prepararEstadoDesdeRed(
  ejemploInicial.red,
  ejemploInicial.id,
);

export const useStoreRed = create<EstadoStoreRed>((set, get) => ({
  ...estadoInicialDerivado,
  notificacionLienzo: null,
  mostrarVistaReporte: false,
  contadorAjusteVista: 1,

  crearNuevaRed: () => {
    const redVacia: RedBayesiana = {
      versionEsquema: '1.0',
      metadatos: {
        id: 'nueva-red-bayesiana',
        titulo: 'Nueva Red Bayesiana',
        dominio: 'Personalizado',
      },
      nodos: [],
    };

    set((estado) => ({
      red: redVacia,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(redVacia),
      notificacionLienzo: {
        tipo: 'info',
        mensaje: 'Nueva red lista. Agrega entre 3 y 10 nodos.',
      },
      idNodoSeleccionado: null,
      idNodoMantaResaltada: null,
      variablesConsulta: [],
      evidencia: {},
      estrategiaEliminacion: 'minimo-relleno',
      ordenManual: [],
      idConsultaPredefinidaSeleccionada: '',
      trazaActiva: null,
      mostrarVistaReporte: false,
      contadorAjusteVista: estado.contadorAjusteVista + 1,
    }));
  },

  cargarEjemploGaleria: (idEjemplo) => {
    const encontrado = CATALOGO_EJEMPLOS.find((item) => item.id === idEjemplo);
    if (!encontrado) return;

    const derivado = prepararEstadoDesdeRed(encontrado.red, encontrado.id);
    set((estado) => ({
      ...derivado,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: `Cargada: ${encontrado.red.metadatos.titulo}`,
      },
      mostrarVistaReporte: false,
      contadorAjusteVista: estado.contadorAjusteVista + 1,
    }));
  },

  importarTextoJson: (textoJson, nombreArchivo) => {
    const parseado = parsearRedJson(textoJson);
    if (!parseado.exito) {
      set({
        notificacionLienzo: {
          tipo: 'error',
          mensaje: `Error al importar${nombreArchivo ? ` "${nombreArchivo}"` : ''}: ${parseado.errores[0]?.mensaje ?? 'JSON inválido'}.`,
        },
      });
      return false;
    }

    const derivado = prepararEstadoDesdeRed(parseado.valor, null);
    set((estado) => ({
      ...derivado,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: `Importado: ${parseado.valor.metadatos.titulo}`,
      },
      mostrarVistaReporte: false,
      contadorAjusteVista: estado.contadorAjusteVista + 1,
    }));
    return true;
  },

  establecerNotificacionLienzo: (notificacion) => {
    set({ notificacionLienzo: notificacion });
  },

  autoOrganizarDiseno: () => {
    const estadoActual = get();
    if (estadoActual.red.nodos.length === 0) return;

    const nuevasPosiciones = calcularAutoDiseno(estadoActual.red.nodos);
    const nuevaRed: RedBayesiana = {
      ...estadoActual.red,
      nodos: estadoActual.red.nodos.map((nodo) => ({
        ...nodo,
        posicion: nuevasPosiciones[nodo.id] ?? nodo.posicion,
      })),
    };

    set((previo) => ({
      red: nuevaRed,
      contadorAjusteVista: previo.contadorAjusteVista + 1,
    }));
  },

  seleccionarNodo: (idNodo) => {
    set({ idNodoSeleccionado: idNodo });
  },

  alternarResaltadoMantaMarkov: (idNodo) => {
    set((estado) => ({
      idNodoMantaResaltada:
        estado.idNodoMantaResaltada === idNodo ? null : idNodo,
    }));
  },

  agregarNodo: (posicion) => {
    const estado = get();
    if (estado.red.nodos.length >= MAX_NODOS_RED) {
      set({
        notificacionLienzo: {
          tipo: 'error',
          mensaje: `Máximo permitido: ${MAX_NODOS_RED} nodos.`,
        },
      });
      return null;
    }

    const idsExistentes = new Set(estado.red.nodos.map((n) => n.id));
    let indice = estado.red.nodos.length + 1;
    let nuevoId = `X${indice}`;
    while (idsExistentes.has(nuevoId)) {
      indice += 1;
      nuevoId = `X${indice}`;
    }

    const columna = estado.red.nodos.length % 3;
    const fila = Math.floor(estado.red.nodos.length / 3);
    const coordenada: CoordenadaLienzo = posicion ?? {
      x: 80 + columna * 260,
      y: 80 + fila * 170,
    };

    const nuevoNodo: NodoBayes = {
      id: nuevoId,
      nombre: `Variable ${indice}`,
      estados: [...ESTADOS_BINARIOS_CANONICOS],
      etiquetasEstados: { '1': 'Sí', '0': 'No' },
      padres: [],
      posicion: coordenada,
      cpt: crearCptUniforme(ESTADOS_BINARIOS_CANONICOS, [], {}),
    };

    const nuevaRed: RedBayesiana = {
      ...estado.red,
      nodos: [...estado.red.nodos, nuevoNodo],
    };

    const siguientesConsultas =
      estado.variablesConsulta.length > 0 ? estado.variablesConsulta : [nuevoId];

    const nuevoOrdenManual = sincronizarOrdenManual(
      nuevaRed,
      siguientesConsultas,
      estado.evidencia,
      estado.ordenManual,
    );

    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      idNodoSeleccionado: nuevoId,
      variablesConsulta: siguientesConsultas,
      ordenManual: nuevoOrdenManual,
      trazaActiva: null,
    });

    return nuevoId;
  },

  eliminarNodo: (idNodo) => {
    const estado = get();
    if (!estado.red.nodos.some((n) => n.id === idNodo)) return;

    const nodosFiltrados = estado.red.nodos.filter((n) => n.id !== idNodo);

    const nodosActualizados: NodoBayes[] = nodosFiltrados.map((nodo) => {
      if (!nodo.padres.includes(idNodo)) return nodo;
      const nuevosPadres = nodo.padres.filter((p) => p !== idNodo);
      const dominiosPadres = obtenerDominiosPadres(nodosFiltrados, nuevosPadres);
      return {
        ...nodo,
        padres: nuevosPadres,
        cpt: redimensionarCptNodo(nodo, nodo.estados, nuevosPadres, dominiosPadres),
      };
    });

    const nuevaRed: RedBayesiana = {
      ...estado.red,
      nodos: nodosActualizados,
    };

    const nuevasConsultas = estado.variablesConsulta.filter((q) => q !== idNodo);
    const nuevaEvidencia: Record<IdNodo, ValorEstado> = {};
    for (const [clave, valor] of Object.entries(estado.evidencia)) {
      if (clave !== idNodo) {
        nuevaEvidencia[clave] = valor;
      }
    }

    const nuevoOrdenManual = sincronizarOrdenManual(
      nuevaRed,
      nuevasConsultas,
      nuevaEvidencia,
      estado.ordenManual.filter((v) => v !== idNodo),
    );

    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      idNodoSeleccionado:
        estado.idNodoSeleccionado === idNodo
          ? (nodosActualizados[0]?.id ?? null)
          : estado.idNodoSeleccionado,
      idNodoMantaResaltada:
        estado.idNodoMantaResaltada === idNodo ? null : estado.idNodoMantaResaltada,
      variablesConsulta: nuevasConsultas,
      evidencia: nuevaEvidencia,
      ordenManual: nuevoOrdenManual,
      trazaActiva: null,
    });
  },

  actualizarPosicionNodo: (idNodo, posicion) => {
    set((estado) => ({
      red: {
        ...estado.red,
        nodos: estado.red.nodos.map((nodo) =>
          nodo.id === idNodo
            ? {
                ...nodo,
                posicion: {
                  x: Math.round(posicion.x),
                  y: Math.round(posicion.y),
                },
              }
            : nodo,
        ),
      },
    }));
  },

  conectarArista: (idOrigen, idDestino) => {
    const estado = get();
    const verificacion = puedeAgregarArista(estado.red, idOrigen, idDestino);
    if (!verificacion.permitida) {
      set({
        notificacionLienzo: {
          tipo: 'error',
          mensaje: verificacion.razon,
          ...(verificacion.rutaCiclo !== undefined
            ? { rutaCiclo: verificacion.rutaCiclo }
            : {}),
        },
      });
      return false;
    }

    const nodosActualizados = estado.red.nodos.map((nodo) => {
      if (nodo.id !== idDestino) return nodo;
      const nuevosPadres = [...nodo.padres, idOrigen];
      const dominiosPadres = obtenerDominiosPadres(estado.red.nodos, nuevosPadres);
      return {
        ...nodo,
        padres: nuevosPadres,
        cpt: redimensionarCptNodo(nodo, nodo.estados, nuevosPadres, dominiosPadres),
      };
    });

    const nuevaRed: RedBayesiana = {
      ...estado.red,
      nodos: nodosActualizados,
    };

    const nuevoOrdenManual = sincronizarOrdenManual(
      nuevaRed,
      estado.variablesConsulta,
      estado.evidencia,
      estado.ordenManual,
    );

    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      ordenManual: nuevoOrdenManual,
      trazaActiva: null,
      notificacionLienzo: {
        tipo: 'exito',
        mensaje: `Arista ${idOrigen} → ${idDestino} agregada.`,
      },
    });
    return true;
  },

  alternarPadreNodo: (idNodoHijo, idPadre) => {
    const estado = get();
    const nodoHijo = estado.red.nodos.find((n) => n.id === idNodoHijo);
    if (!nodoHijo) return false;

    if (!nodoHijo.padres.includes(idPadre)) {
      return estado.conectarArista(idPadre, idNodoHijo);
    }

    const nodosActualizados = estado.red.nodos.map((nodo) => {
      if (nodo.id !== idNodoHijo) return nodo;
      const nuevosPadres = nodo.padres.filter((p) => p !== idPadre);
      const dominiosPadres = obtenerDominiosPadres(estado.red.nodos, nuevosPadres);
      return {
        ...nodo,
        padres: nuevosPadres,
        cpt: redimensionarCptNodo(nodo, nodo.estados, nuevosPadres, dominiosPadres),
      };
    });

    const nuevaRed: RedBayesiana = {
      ...estado.red,
      nodos: nodosActualizados,
    };

    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      ordenManual: sincronizarOrdenManual(
        nuevaRed,
        estado.variablesConsulta,
        estado.evidencia,
        estado.ordenManual,
      ),
      trazaActiva: null,
    });
    return true;
  },

  actualizarDatosNodo: (idNodo, cambios) => {
    set((estado) => {
      const nodosActualizados = estado.red.nodos.map((nodo) => {
        if (nodo.id !== idNodo) return nodo;
        const nuevoNombre =
          cambios.nombre !== undefined ? cambios.nombre : nodo.nombre;
        const nuevaDescripcion =
          cambios.descripcion !== undefined
            ? cambios.descripcion
            : nodo.descripcion;

        const copiaBase: NodoBayes = {
          id: nodo.id,
          nombre: nuevoNombre.length > 0 ? nuevoNombre : nodo.id,
          ...(nuevaDescripcion !== undefined && nuevaDescripcion.trim().length > 0
            ? { descripcion: nuevaDescripcion }
            : {}),
          estados: nodo.estados,
          ...(nodo.etiquetasEstados !== undefined
            ? { etiquetasEstados: nodo.etiquetasEstados }
            : {}),
          padres: nodo.padres,
          posicion: nodo.posicion,
          cpt: nodo.cpt,
          ...(nodo.esLatente !== undefined ? { esLatente: nodo.esLatente } : {}),
        };
        return copiaBase;
      });

      const nuevaRed: RedBayesiana = {
        ...estado.red,
        nodos: nodosActualizados,
      };
      return {
        red: nuevaRed,
        idEjemploActivo: null,
        problemasValidacion: validarRedBayesiana(nuevaRed),
      };
    });
  },

  actualizarEstadosNodo: (idNodo, nuevosEstadosCrudos, etiquetasEstados) => {
    const limpios = nuevosEstadosCrudos
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const unicos = Array.from(new Set(limpios));

    if (unicos.length < 2 || unicos.length !== limpios.length) {
      return {
        exito: false,
        mensaje: 'Cada variable requiere al menos 2 estados únicos.',
      };
    }

    const estado = get();
    const nodosActualizados: NodoBayes[] = estado.red.nodos.map((nodo) => {
      if (nodo.id === idNodo) {
        const dominiosPadresPropios = obtenerDominiosPadres(
          estado.red.nodos,
          nodo.padres,
        );
        const nuevaCpt = redimensionarCptNodo(
          nodo,
          unicos,
          nodo.padres,
          dominiosPadresPropios,
        );

        const esBinarioCanonico =
          unicos.length === 2 && unicos[0] === '1' && unicos[1] === '0';
        const etiquetasFinales =
          etiquetasEstados ??
          (esBinarioCanonico ? { '1': 'Sí', '0': 'No' } : undefined);

        return {
          id: nodo.id,
          nombre: nodo.nombre,
          ...(nodo.descripcion !== undefined
            ? { descripcion: nodo.descripcion }
            : {}),
          estados: unicos,
          ...(etiquetasFinales !== undefined
            ? { etiquetasEstados: etiquetasFinales }
            : {}),
          padres: nodo.padres,
          posicion: nodo.posicion,
          cpt: nuevaCpt,
          ...(nodo.esLatente !== undefined ? { esLatente: nodo.esLatente } : {}),
        };
      }

      if (nodo.padres.includes(idNodo)) {
        const dominiosPadresHijo = obtenerDominiosPadres(estado.red.nodos, nodo.padres);
        dominiosPadresHijo[idNodo] = unicos;
        return {
          ...nodo,
          cpt: redimensionarCptNodo(
            nodo,
            nodo.estados,
            nodo.padres,
            dominiosPadresHijo,
          ),
        };
      }

      return nodo;
    });

    const nuevaRed: RedBayesiana = {
      ...estado.red,
      nodos: nodosActualizados,
    };

    const nuevaEvidencia: Record<IdNodo, ValorEstado> = { ...estado.evidencia };
    const valorActualEvidencia = nuevaEvidencia[idNodo];
    if (
      valorActualEvidencia !== undefined &&
      !unicos.includes(valorActualEvidencia)
    ) {
      nuevaEvidencia[idNodo] = unicos[0]!;
    }

    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      evidencia: nuevaEvidencia,
      trazaActiva: null,
    });

    return { exito: true };
  },

  actualizarProbabilidadCeldaCpt: (
    idNodo,
    indiceFila,
    estadoEditado,
    nuevoValor,
    autocompletarBinario = true,
  ) => {
    const estado = get();
    const nodo = estado.red.nodos.find((n) => n.id === idNodo);
    if (!nodo) return;

    const nuevaCpt: FilaCPT[] = nodo.cpt.map((fila, idx) => {
      if (idx !== indiceFila) return fila;

      const siguientesProbs: Record<ValorEstado, number> = {
        ...fila.probabilidades,
        [estadoEditado]: nuevoValor,
      };

      if (
        autocompletarBinario &&
        nodo.estados.length === 2 &&
        estadoEditado === nodo.estados[0] &&
        Number.isFinite(nuevoValor) &&
        nuevoValor >= 0 &&
        nuevoValor <= 1
      ) {
        const segundoEstado = nodo.estados[1]!;
        siguientesProbs[segundoEstado] = autocompletarFilaBinaria(nuevoValor);
      }

      return {
        cuando: fila.cuando,
        probabilidades: siguientesProbs,
      };
    });

    const nuevaRed = actualizarCptNodo(estado.red, idNodo, nuevaCpt);
    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      trazaActiva: null,
    });
  },

  normalizarFilaCpt: (idNodo, indiceFila) => {
    const estado = get();
    const nodo = estado.red.nodos.find((n) => n.id === idNodo);
    if (!nodo) return;

    const nuevaCpt: FilaCPT[] = nodo.cpt.map((fila, idx) => {
      if (idx !== indiceFila) return fila;
      return {
        cuando: fila.cuando,
        probabilidades: normalizarDistribucionFila(nodo.estados, fila.probabilidades),
      };
    });

    const nuevaRed = actualizarCptNodo(estado.red, idNodo, nuevaCpt);
    set({
      red: nuevaRed,
      idEjemploActivo: null,
      problemasValidacion: validarRedBayesiana(nuevaRed),
      trazaActiva: null,
    });
  },

  establecerRolVariableConsulta: (idNodo, rol, valorEvidencia) => {
    const estado = get();
    const nodo = estado.red.nodos.find((n) => n.id === idNodo);
    if (!nodo) return;

    let nuevasConsultas = estado.variablesConsulta.filter((q) => q !== idNodo);
    const nuevaEvidencia: Record<IdNodo, ValorEstado> = {};
    for (const [clave, valor] of Object.entries(estado.evidencia)) {
      if (clave !== idNodo) {
        nuevaEvidencia[clave] = valor;
      }
    }

    if (rol === 'consulta') {
      const ordenCanonico = estado.red.nodos.map((n) => n.id);
      const conjuntoQ = new Set([...nuevasConsultas, idNodo]);
      nuevasConsultas = ordenCanonico.filter((id) => conjuntoQ.has(id));
    } else if (rol === 'evidencia') {
      const valorInicial =
        valorEvidencia && nodo.estados.includes(valorEvidencia)
          ? valorEvidencia
          : (nodo.estados[0] ?? '1');
      nuevaEvidencia[idNodo] = valorInicial;
    }

    const nuevoOrdenManual = sincronizarOrdenManual(
      estado.red,
      nuevasConsultas,
      nuevaEvidencia,
      estado.ordenManual,
    );

    set({
      variablesConsulta: nuevasConsultas,
      evidencia: nuevaEvidencia,
      ordenManual: nuevoOrdenManual,
      idConsultaPredefinidaSeleccionada: '',
      trazaActiva: null,
    });
  },

  limpiarConsultaYEvidencia: () => {
    set({
      variablesConsulta: [],
      evidencia: {},
      ordenManual: [],
      idConsultaPredefinidaSeleccionada: '',
      trazaActiva: null,
    });
  },

  cargarConsultaPredefinida: (idConsulta) => {
    const estado = get();
    const lista = estado.red.consultasPredefinidas ?? [];
    if (lista.length === 0) return;

    const idObjetivo =
      idConsulta ??
      (estado.idConsultaPredefinidaSeleccionada || lista[0]!.id);
    const consulta = lista.find((c) => c.id === idObjetivo) ?? lista[0]!;

    const estrategia: EstrategiaEliminacion =
      consulta.ordenSugerido && consulta.ordenSugerido.length > 0
        ? 'manual'
        : 'minimo-relleno';

    const ordenManual = sincronizarOrdenManual(
      estado.red,
      consulta.variablesConsulta,
      consulta.evidencia,
      consulta.ordenSugerido ?? [],
    );

    let trazaActiva: TrazaEliminacionVariables | null = null;

    if (estado.problemasValidacion.length === 0) {
      const resultado = ejecutarEliminacionVariables(estado.red, {
        variablesConsulta: consulta.variablesConsulta,
        evidencia: consulta.evidencia,
        estrategia,
        ...(estrategia === 'manual' ? { ordenManual } : {}),
      });
      if (resultado.exito) {
        trazaActiva = resultado.traza;
      }
    }

    set({
      idConsultaPredefinidaSeleccionada: consulta.id,
      variablesConsulta: [...consulta.variablesConsulta],
      evidencia: { ...consulta.evidencia },
      estrategiaEliminacion: estrategia,
      ordenManual,
      trazaActiva,
    });
  },

  establecerEstrategiaEliminacion: (estrategia) => {
    const estado = get();
    const ordenManual = sincronizarOrdenManual(
      estado.red,
      estado.variablesConsulta,
      estado.evidencia,
      estado.ordenManual,
    );

    let nuevaTraza = estado.trazaActiva;

    if (
      estado.trazaActiva !== null &&
      estado.problemasValidacion.length === 0 &&
      estado.variablesConsulta.length > 0
    ) {
      const resultado = ejecutarEliminacionVariables(estado.red, {
        variablesConsulta: estado.variablesConsulta,
        evidencia: estado.evidencia,
        estrategia,
        ...(estrategia === 'manual' ? { ordenManual } : {}),
      });
      if (resultado.exito) {
        nuevaTraza = resultado.traza;
      }
    }

    set({
      estrategiaEliminacion: estrategia,
      ordenManual,
      trazaActiva: nuevaTraza,
    });
  },

  ejecutarInferenciaActual: () => {
    const estado = get();
    const ordenManual = sincronizarOrdenManual(
      estado.red,
      estado.variablesConsulta,
      estado.evidencia,
      estado.ordenManual,
    );

    const resultado = ejecutarEliminacionVariables(estado.red, {
      variablesConsulta: estado.variablesConsulta,
      evidencia: estado.evidencia,
      estrategia: estado.estrategiaEliminacion,
      ...(estado.estrategiaEliminacion === 'manual' ? { ordenManual } : {}),
      verificarConEnumeracionCompleta: true,
    });

    if (!resultado.exito) {
      set({
        trazaActiva: null,
        ordenManual,
      });
      return false;
    }

    set({
      trazaActiva: resultado.traza,
      ordenManual,
    });
    return true;
  },

  establecerMostrarVistaReporte: (mostrar) => {
    set({ mostrarVistaReporte: mostrar });
  },
}));
