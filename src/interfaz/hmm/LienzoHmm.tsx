//Autor Leonardo Soria Raya
import {
  Background,
  BackgroundVariant,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  useReactFlow,
  type EdgeTypes,
  type NodeChange,
  type NodeTypes,
  type OnNodeDrag,
} from '@xyflow/react';
import { Eye, EyeOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NotificacionFlotante } from '../NotificacionFlotante';
import { useStoreHmm } from '../store/useStoreHmm';
import { useStoreSesion } from '../store/useStoreSesion';
import {
  AristaTransicionHmm,
  type AristaFlujoHmm,
} from './AristaTransicionHmm';
import { NodoEstadoHmm, type NodoFlujoEstadoHmm } from './NodoEstadoHmm';

const TIPOS_NODOS_HMM: NodeTypes = {
  estadoHmm: NodoEstadoHmm,
};

const TIPOS_ARISTAS_HMM: EdgeTypes = {
  transicionHmm: AristaTransicionHmm,
};

function ContenidoLienzoHmm() {
  const flujo = useReactFlow();

  const tipoProblema = useStoreSesion((s) => s.tipoProblema);
  const modelo = useStoreHmm((s) => s.modelo);
  const problemasModelo = useStoreHmm((s) => s.problemasModelo);
  const idEstadoSeleccionado = useStoreHmm((s) => s.idEstadoSeleccionado);
  const ocultarTransicionesNulas = useStoreHmm(
    (s) => s.ocultarTransicionesNulas,
  );
  const trazaViterbi = useStoreHmm((s) => s.trazaViterbi);
  const notificacion = useStoreHmm((s) => s.notificacionLienzo);
  const contadorAjusteVista = useStoreHmm((s) => s.contadorAjusteVista);

  const seleccionarEstado = useStoreHmm((s) => s.seleccionarEstado);
  const actualizarPosicionEstado = useStoreHmm(
    (s) => s.actualizarPosicionEstado,
  );
  const establecerOcultarTransicionesNulas = useStoreHmm(
    (s) => s.establecerOcultarTransicionesNulas,
  );
  const establecerNotificacion = useStoreHmm(
    (s) => s.establecerNotificacionLienzo,
  );

  useEffect(() => {
    if (modelo.estados.length === 0) return;
    const t = window.setTimeout(() => {
      void flujo.fitView({ padding: 0.48, duration: 200 });
    }, 60);
    return () => clearTimeout(t);
  }, [modelo.metadatos.id, modelo.estados.length, contadorAjusteVista, flujo]);

  const erroresEstados = useMemo(() => {
    const set = new Set<string>();
    for (const p of problemasModelo) {
      if (p.idNodo) set.add(p.idNodo);
    }
    return set;
  }, [problemasModelo]);

  const mostrarRutaViterbi =
    tipoProblema === 'decodificacion-hmm' &&
    trazaViterbi !== null &&
    !trazaViterbi.esSecuenciaImposible;

  const pasosPorEstadoViterbi = useMemo(() => {
    const mapa = new Map<string, number[]>();
    if (!mostrarRutaViterbi || !trazaViterbi) return mapa;
    trazaViterbi.secuenciaOptima.ids.forEach((id, idx) => {
      const lista = mapa.get(id) ?? [];
      lista.push(idx + 1);
      mapa.set(id, lista);
    });
    return mapa;
  }, [mostrarRutaViterbi, trazaViterbi]);

  const pasosPorAristaViterbi = useMemo(() => {
    const mapa = new Map<string, number[]>();
    if (!mostrarRutaViterbi || !trazaViterbi) return mapa;
    const ids = trazaViterbi.secuenciaOptima.ids;
    for (let idx = 0; idx < ids.length - 1; idx += 1) {
      const clave = `${ids[idx]}->${ids[idx + 1]}`;
      const lista = mapa.get(clave) ?? [];
      lista.push(idx + 1);
      mapa.set(clave, lista);
    }
    return mapa;
  }, [mostrarRutaViterbi, trazaViterbi]);

  const generarNodos = useCallback((): NodoFlujoEstadoHmm[] => {
    return modelo.estados.map((est, idxEstado) => ({
      id: est.id,
      type: 'estadoHmm',
      position: { x: est.posicion.x, y: est.posicion.y },
      data: {
        idEstado: est.id,
        nombre: est.nombre,
        pi: modelo.pi[idxEstado] ?? 0,
        emisiones: modelo.simbolos.map((sim, idxSim) => ({
          idSimbolo: sim.id,
          probabilidad: modelo.B[idxEstado]?.[idxSim] ?? 0,
        })),
        seleccionado: idEstadoSeleccionado === est.id,
        tieneErrorFila: erroresEstados.has(est.id),
        pasosOptimosViterbi: pasosPorEstadoViterbi.get(est.id) ?? [],
      },
    }));
  }, [
    modelo,
    idEstadoSeleccionado,
    erroresEstados,
    pasosPorEstadoViterbi,
  ]);

  const [nodes, setNodes] = useState<NodoFlujoEstadoHmm[]>(generarNodos);

  useEffect(() => {
    setNodes(generarNodos());
  }, [generarNodos]);

  const centroide = useMemo(() => {
    if (nodes.length === 0) return { x: 300, y: 200 };
    const suma = nodes.reduce(
      (acc, n) => ({ x: acc.x + n.position.x + 106, y: acc.y + n.position.y + 60 }),
      { x: 0, y: 0 },
    );
    return { x: suma.x / nodes.length, y: suma.y / nodes.length };
  }, [nodes]);

  const aristasFlujo: AristaFlujoHmm[] = useMemo(() => {
    const lista: AristaFlujoHmm[] = [];
    const n = modelo.estados.length;

    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const prob = modelo.A[i]?.[j] ?? 0;
        const idOrigen = modelo.estados[i]!.id;
        const idDestino = modelo.estados[j]!.id;
        const clave = `${idOrigen}->${idDestino}`;
        const pasosViterbi = pasosPorAristaViterbi.get(clave) ?? [];
        const resaltada = pasosViterbi.length > 0;

        if (ocultarTransicionesNulas && prob <= 0 && !resaltada) {
          continue;
        }

        const esAutoBucle = i === j;
        const probInversa = modelo.A[j]?.[i] ?? 0;
        const inversaResaltada =
          (pasosPorAristaViterbi.get(`${idDestino}->${idOrigen}`)?.length ?? 0) > 0;
        const inversaVisible =
          !ocultarTransicionesNulas || probInversa > 0 || inversaResaltada;
        const esBidireccional = !esAutoBucle && inversaVisible;

        const color = resaltada ? '#059669' : '#475569';

        lista.push({
          id: clave,
          source: idOrigen,
          target: idDestino,
          type: 'transicionHmm',
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color,
          },
          style: {
            stroke: color,
            strokeWidth: resaltada ? 2.6 : 1.6,
          },
          data: {
            probabilidad: prob,
            esAutoBucle,
            esBidireccional,
            centroideX: centroide.x,
            centroideY: centroide.y,
            pasosViterbi,
            resaltada,
          },
        });
      }
    }

    return lista;
  }, [
    modelo.estados,
    modelo.A,
    ocultarTransicionesNulas,
    pasosPorAristaViterbi,
    centroide.x,
    centroide.y,
  ]);

  const manejarCambiosNodos = useCallback(
    (cambios: NodeChange<NodoFlujoEstadoHmm>[]) => {
      setNodes((nds) => applyNodeChanges(cambios, nds));
    },
    [],
  );

  const manejarFinArrastre: OnNodeDrag<NodoFlujoEstadoHmm> = useCallback(
    (_, nodo) => {
      actualizarPosicionEstado(nodo.id, {
        x: Math.round(nodo.position.x),
        y: Math.round(nodo.position.y),
      });
    },
    [actualizarPosicionEstado],
  );

  return (
    <section
      aria-label="Lienzo interactivo de la Cadena de Markov Oculta"
      className="relative h-full w-full bg-slate-50 overflow-hidden"
    >
      <div className="ocultar-en-impresion absolute right-3 top-3 z-20">
        <button
          type="button"
          onClick={() =>
            establecerOcultarTransicionesNulas(!ocultarTransicionesNulas)
          }
          className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
            ocultarTransicionesNulas
              ? 'border-blue-300 bg-blue-50 text-blue-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          {ocultarTransicionesNulas ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Ocultar a_ij = 0</span>
        </button>
      </div>

      {notificacion && (
        <NotificacionFlotante
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          clasePosicion="top-12"
          onCerrar={() => establecerNotificacion(null)}
        />
      )}

      {mostrarRutaViterbi && trazaViterbi && (
        <div className="ocultar-en-impresion absolute bottom-3 left-3 z-20 rounded-lg border border-emerald-300 bg-emerald-50/95 px-2.5 py-1 text-xs">
          <span className="font-bold text-emerald-900">Ruta Q*: </span>
          <span className="font-mono font-bold text-emerald-800">
            {trazaViterbi.secuenciaOptima.ids.join(' → ')}
          </span>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={aristasFlujo}
        nodeTypes={TIPOS_NODOS_HMM}
        edgeTypes={TIPOS_ARISTAS_HMM}
        nodesConnectable={false}
        onNodesChange={manejarCambiosNodos}
        onNodeDragStop={manejarFinArrastre}
        onNodeClick={(_, nodo) => seleccionarEstado(nodo.id)}
        onPaneClick={() => seleccionarEstado(null)}
        fitView
        fitViewOptions={{ padding: 0.48 }}
        minZoom={0.25}
        maxZoom={2.5}
        snapToGrid
        snapGrid={[12, 12]}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={16}
          size={1}
          color="#cbd5e1"
        />
      </ReactFlow>
    </section>
  );
}

export function LienzoHmm() {
  return (
    <ReactFlowProvider>
      <ContenidoLienzoHmm />
    </ReactFlowProvider>
  );
}
