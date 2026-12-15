import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type DefaultEdgeOptions,
  type Edge,
  type NodeChange,
  type NodeTypes,
  type OnNodeDrag,
} from '@xyflow/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calcularMantaMarkov,
  podarNodosIrrelevantes,
  type IdNodo,
} from '../nucleo';
import {
  NodoGrafo,
  type NodoFlujoGrafo,
  type RolConsultaNodo,
} from './NodoGrafo';
import { NotificacionFlotante } from './NotificacionFlotante';
import { useStoreRed } from './store/useStoreRed';

const TIPOS_NODOS: NodeTypes = {
  nodoBayes: NodoGrafo,
};

const OPCIONES_ARISTAS_DEFECTO: DefaultEdgeOptions = {
  type: 'smoothstep',
  animated: false,
};

function ContenidoLienzo() {
  const flujo = useReactFlow();

  const red = useStoreRed((s) => s.red);
  const variablesConsulta = useStoreRed((s) => s.variablesConsulta);
  const evidencia = useStoreRed((s) => s.evidencia);
  const problemasValidacion = useStoreRed((s) => s.problemasValidacion);
  const idNodoSeleccionado = useStoreRed((s) => s.idNodoSeleccionado);
  const idNodoMantaResaltada = useStoreRed((s) => s.idNodoMantaResaltada);
  const trazaActiva = useStoreRed((s) => s.trazaActiva);
  const notificacion = useStoreRed((s) => s.notificacionLienzo);
  const contadorAjusteVista = useStoreRed((s) => s.contadorAjusteVista);

  const seleccionarNodo = useStoreRed((s) => s.seleccionarNodo);
  const actualizarPosicionNodo = useStoreRed((s) => s.actualizarPosicionNodo);
  const conectarArista = useStoreRed((s) => s.conectarArista);
  const establecerNotificacion = useStoreRed((s) => s.establecerNotificacionLienzo);

  useEffect(() => {
    if (red.nodos.length === 0) return;
    const t = window.setTimeout(() => {
      void flujo.fitView({ padding: 0.25, duration: 200 });
    }, 60);
    return () => clearTimeout(t);
  }, [red.nodos.length, contadorAjusteVista, flujo]);

  const nodosPodados = useMemo(() => {
    if (variablesConsulta.length === 0) return new Set<IdNodo>();
    const poda = podarNodosIrrelevantes(red, variablesConsulta, evidencia);
    return new Set<IdNodo>(poda.nodosPodados.map((n) => n.id));
  }, [red, variablesConsulta, evidencia]);

  const nodosManta = useMemo(() => {
    const conj = new Set<IdNodo>();
    if (!idNodoMantaResaltada) return conj;
    const m = calcularMantaMarkov(red, idNodoMantaResaltada);
    conj.add(idNodoMantaResaltada);
    for (const p of m.padres) conj.add(p);
    for (const h of m.hijos) conj.add(h);
    for (const c of m.copadres) conj.add(c);
    return conj;
  }, [red, idNodoMantaResaltada]);

  const erroresNodos = useMemo(() => {
    const s = new Set<IdNodo>();
    for (const p of problemasValidacion) {
      if (p.idNodo) s.add(p.idNodo);
    }
    return s;
  }, [problemasValidacion]);

  const generarNodosFlujo = useCallback((): NodoFlujoGrafo[] => {
    return red.nodos.map((n) => {
      let rol: RolConsultaNodo = 'oculto-activo';
      if (variablesConsulta.includes(n.id)) {
        rol = 'consulta';
      } else if (n.id in evidencia) {
        rol = 'evidencia';
      } else if (nodosPodados.has(n.id)) {
        rol = 'podado';
      }

      const valEv = evidencia[n.id];
      const resumenPost =
        rol === 'consulta' && trazaActiva?.paso6?.posteriorPorEstado
          ? {
              estado: n.estados[0]!,
              probabilidad:
                trazaActiva.paso6.posteriorPorEstado[n.estados[0]!] ?? 0,
            }
          : undefined;

      return {
        id: n.id,
        type: 'nodoBayes',
        position: { x: n.posicion.x, y: n.posicion.y },
        data: {
          idNodo: n.id,
          nombre: n.nombre,
          estados: n.estados,
          ...(n.etiquetasEstados !== undefined
            ? { etiquetasEstados: n.etiquetasEstados }
            : {}),
          rol,
          ...(valEv !== undefined ? { valorEvidencia: valEv } : {}),
          seleccionado: idNodoSeleccionado === n.id,
          tieneErrorValidacion: erroresNodos.has(n.id),
          enMantaMarkov: nodosManta.has(n.id),
          ...(resumenPost !== undefined ? { resumenPosterior: resumenPost } : {}),
        },
      };
    });
  }, [
    red.nodos,
    variablesConsulta,
    evidencia,
    nodosPodados,
    trazaActiva,
    idNodoSeleccionado,
    erroresNodos,
    nodosManta,
  ]);

  const [nodes, setNodes] = useState<NodoFlujoGrafo[]>(generarNodosFlujo);

  useEffect(() => {
    setNodes(generarNodosFlujo());
  }, [generarNodosFlujo]);

  const aristasFlujo: Edge[] = useMemo(() => {
    const conocidos = new Set(red.nodos.map((n) => n.id));
    const lista: Edge[] = [];

    for (const n of red.nodos) {
      for (const p of n.padres) {
        if (!conocidos.has(p)) continue;
        const esPodada = nodosPodados.has(p) || nodosPodados.has(n.id);
        const color = esPodada ? '#94a3b8' : '#475569';

        lista.push({
          id: `${p}->${n.id}`,
          source: p,
          target: n.id,
          type: 'smoothstep',
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 18,
            height: 18,
            color,
          },
          style: {
            stroke: color,
            strokeWidth: 1.7,
            ...(esPodada ? { strokeDasharray: '5 4', opacity: 0.6 } : {}),
          },
        });
      }
    }
    return lista;
  }, [red.nodos, nodosPodados]);

  const manejarCambiosNodos = useCallback(
    (cambios: NodeChange<NodoFlujoGrafo>[]) => {
      setNodes((nds) => applyNodeChanges(cambios, nds));
    },
    [],
  );

  const manejarFinArrastreNodo: OnNodeDrag<NodoFlujoGrafo> = useCallback(
    (_, nodo) => {
      actualizarPosicionNodo(nodo.id, {
        x: Math.round(nodo.position.x),
        y: Math.round(nodo.position.y),
      });
    },
    [actualizarPosicionNodo],
  );

  const manejarConexion = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target || c.source === c.target) return;
      conectarArista(c.source, c.target);
    },
    [conectarArista],
  );

  return (
    <section
      aria-label="Lienzo interactivo del Grafo Dirigido Acíclico (DAG)"
      className="relative h-full w-full bg-slate-50 overflow-hidden"
    >
      {notificacion && (
        <NotificacionFlotante
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          {...(notificacion.rutaCiclo !== undefined
            ? { rutaCiclo: notificacion.rutaCiclo }
            : {})}
          onCerrar={() => establecerNotificacion(null)}
        />
      )}

      <ReactFlow
        nodes={nodes}
        edges={aristasFlujo}
        nodeTypes={TIPOS_NODOS}
        connectionMode={ConnectionMode.Loose}
        defaultEdgeOptions={OPCIONES_ARISTAS_DEFECTO}
        onNodesChange={manejarCambiosNodos}
        onNodeDragStop={manejarFinArrastreNodo}
        onConnect={manejarConexion}
        onNodeClick={(_, nodo) => seleccionarNodo(nodo.id)}
        onPaneClick={() => seleccionarNodo(null)}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        minZoom={0.2}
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

export function LienzoGrafo() {
  return (
    <ReactFlowProvider>
      <ContenidoLienzo />
    </ReactFlowProvider>
  );
}
