// autor Cesar Ambris

import { Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  MAX_ESTADOS_HMM,
  MAX_SIMBOLOS_HMM,
  MIN_ESTADOS_HMM,
  MIN_SIMBOLOS_HMM,
} from '../../nucleo';
import { useStoreHmm } from '../store/useStoreHmm';
import { EditorSecuenciaHmm } from './EditorSecuenciaHmm';
import { TablaMatrizEstocastica } from './TablaMatrizEstocastica';

/**
 * Panel izquierdo para editar estados ocultos S, alfabeto V,
 * distribuciones (π, A, B) y la secuencia de observaciones O.
 */
export function PanelEditorHmm() {
  const modelo = useStoreHmm((s) => s.modelo);
  const idEstadoSeleccionado = useStoreHmm((s) => s.idEstadoSeleccionado);

  const actualizarMetadatosHmm = useStoreHmm((s) => s.actualizarMetadatosHmm);
  const seleccionarEstado = useStoreHmm((s) => s.seleccionarEstado);
  const agregarEstado = useStoreHmm((s) => s.agregarEstado);
  const eliminarEstado = useStoreHmm((s) => s.eliminarEstado);
  const actualizarDatosEstado = useStoreHmm((s) => s.actualizarDatosEstado);
  const agregarSimbolo = useStoreHmm((s) => s.agregarSimbolo);
  const eliminarSimbolo = useStoreHmm((s) => s.eliminarSimbolo);
  const actualizarCeldaPi = useStoreHmm((s) => s.actualizarCeldaPi);
  const normalizarPi = useStoreHmm((s) => s.normalizarPi);
  const actualizarCeldaA = useStoreHmm((s) => s.actualizarCeldaA);
  const normalizarFilaA = useStoreHmm((s) => s.normalizarFilaA);
  const actualizarCeldaB = useStoreHmm((s) => s.actualizarCeldaB);
  const normalizarFilaB = useStoreHmm((s) => s.normalizarFilaB);

  const [nuevoSimboloId, setNuevoSimboloId] = useState('');
  const [errorEditor, setErrorEditor] = useState<string | null>(null);

  const estadoActivo =
    modelo.estados.find((e) => e.id === idEstadoSeleccionado) ?? null;

  const idsEstados = modelo.estados.map((e) => e.id);
  const idsSimbolos = modelo.simbolos.map((s) => s.id);

  const manejarAgregarEstado = () => {
    const res = agregarEstado();
    setErrorEditor(res.exito ? null : (res.mensaje ?? 'Error al agregar estado'));
  };

  const manejarEliminarEstado = (idEstado: string) => {
    const res = eliminarEstado(idEstado);
    setErrorEditor(res.exito ? null : (res.mensaje ?? 'No se pudo eliminar'));
  };

  const manejarAgregarSimbolo = (e: FormEvent) => {
    e.preventDefault();
    const res = agregarSimbolo(nuevoSimboloId);
    if (!res.exito) {
      setErrorEditor(res.mensaje ?? 'Símbolo inválido');
    } else {
      setNuevoSimboloId('');
      setErrorEditor(null);
    }
  };

  const manejarEliminarSimbolo = (idSimbolo: string) => {
    const res = eliminarSimbolo(idSimbolo);
    setErrorEditor(res.exito ? null : (res.mensaje ?? 'No se pudo eliminar'));
  };

  return (
    <aside
      aria-label="Editor de Modelo Oculto de Markov"
      className="flex h-full flex-col overflow-y-auto bg-white p-3 space-y-3 border-r border-slate-200"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={manejarAgregarEstado}
          disabled={modelo.estados.length >= MAX_ESTADOS_HMM}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Agregar estado</span>
        </button>

        {estadoActivo && (
          <button
            type="button"
            onClick={() => manejarEliminarEstado(estadoActivo.id)}
            disabled={modelo.estados.length <= MIN_ESTADOS_HMM}
            title={`Eliminar estado ${estadoActivo.id}`}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:text-slate-300"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Eliminar</span>
          </button>
        )}
      </div>

      {errorEditor && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-800"
        >
          {errorEditor}
        </p>
      )}

      <input
        id="titulo-modelo-hmm"
        aria-label="Título del modelo HMM"
        placeholder="Título del modelo..."
        type="text"
        value={modelo.metadatos.titulo}
        onChange={(e) => actualizarMetadatosHmm({ titulo: e.target.value })}
        className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
      />

      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-700 block">
          Estados <code className="font-mono text-blue-700">S</code> (
          {modelo.estados.length}/{MAX_ESTADOS_HMM})
        </span>
        <div className="flex flex-wrap gap-1">
          {modelo.estados.map((est) => {
            const activo = est.id === idEstadoSeleccionado;
            return (
              <button
                key={est.id}
                type="button"
                onClick={() => seleccionarEstado(est.id)}
                className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${
                  activo
                    ? 'border-blue-700 bg-blue-600 text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {est.id}
              </button>
            );
          })}
        </div>

        {estadoActivo && (
          <div className="flex items-center gap-2 pt-0.5">
            <span className="font-mono text-sm font-bold text-slate-900 shrink-0">
              {estadoActivo.id}
            </span>
            <input
              type="text"
              aria-label={`Nombre del estado ${estadoActivo.id}`}
              value={estadoActivo.nombre}
              onChange={(e) =>
                actualizarDatosEstado(estadoActivo.id, {
                  nombre: e.target.value,
                })
              }
              className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-700 block">
          Alfabeto <code className="font-mono text-blue-700">V</code> (
          {modelo.simbolos.length}/{MAX_SIMBOLOS_HMM})
        </span>
        <div className="flex flex-wrap gap-1">
          {modelo.simbolos.map((sim) => (
            <span
              key={sim.id}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800"
            >
              <span>{sim.id}</span>
              {modelo.simbolos.length > MIN_SIMBOLOS_HMM && (
                <button
                  type="button"
                  onClick={() => manejarEliminarSimbolo(sim.id)}
                  aria-label={`Eliminar símbolo ${sim.id}`}
                  className="text-slate-400 hover:text-red-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
        </div>
        <form onSubmit={manejarAgregarSimbolo} className="flex gap-1">
          <input
            type="text"
            placeholder="Nuevo símbolo..."
            aria-label="Identificador de nuevo símbolo de observación"
            value={nuevoSimboloId}
            onChange={(e) => setNuevoSimboloId(e.target.value)}
            disabled={modelo.simbolos.length >= MAX_SIMBOLOS_HMM}
            className="flex-1 rounded-md border border-slate-300 px-2 py-0.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={modelo.simbolos.length >= MAX_SIMBOLOS_HMM}
            aria-label="Agregar símbolo al alfabeto"
            className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
      </div>

      <TablaMatrizEstocastica
        titulo="Vector inicial"
        subtituloCodigo="π"
        etiquetasFilas={['π']}
        etiquetasColumnas={idsEstados}
        filas={[modelo.pi]}
        onCambiarCelda={(_, col, valor) => actualizarCeldaPi(col, valor)}
        onNormalizarFila={() => normalizarPi()}
      />

      <TablaMatrizEstocastica
        titulo="Transiciones"
        subtituloCodigo="A"
        etiquetasFilas={idsEstados}
        etiquetasColumnas={idsEstados}
        filas={modelo.A}
        onCambiarCelda={(fila, col, valor) => actualizarCeldaA(fila, col, valor)}
        onNormalizarFila={(fila) => normalizarFilaA(fila)}
      />

      <TablaMatrizEstocastica
        titulo="Emisiones"
        subtituloCodigo="B"
        etiquetasFilas={idsEstados}
        etiquetasColumnas={idsSimbolos}
        filas={modelo.B}
        onCambiarCelda={(fila, col, valor) => actualizarCeldaB(fila, col, valor)}
        onNormalizarFila={(fila) => normalizarFilaB(fila)}
      />

      <EditorSecuenciaHmm />
    </aside>
  );
}
