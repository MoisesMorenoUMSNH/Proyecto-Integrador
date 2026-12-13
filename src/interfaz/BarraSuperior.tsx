// barra superior desarrollado por Cesar Ambris Salguero 
import {
  Activity,
  AlertCircle,
  Download,
  FilePlus2,
  FileUp,
  Network,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';
import {
  CATALOGO_PROBLEMAS_PROBABILISTAS,
  serializarHmmJson,
  serializarRedJson,
  type TipoProblemaProbabilista,
} from '../nucleo';
import { CATALOGO_EJEMPLOS, CATALOGO_EJEMPLOS_HMM } from './catalogoEjemplos';
import { descargarArchivo } from './descargarArchivo';
import { importarArchivoModeloJson } from './importarDocumento';
import { useStoreHmm } from './store/useStoreHmm';
import { useStoreRed } from './store/useStoreRed';
import { useStoreSesion } from './store/useStoreSesion';

export function BarraSuperior() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tipoProblema = useStoreSesion((s) => s.tipoProblema);
  const decisionActual = useStoreSesion((s) => s.decisionActual);
  const seleccionarTipoProblema = useStoreSesion(
    (s) => s.seleccionarTipoProblema,
  );
  const abrirSelectorProblema = useStoreSesion((s) => s.abrirSelectorProblema);

  // Red Bayesiana (Fase 1)
  const red = useStoreRed((s) => s.red);
  const idEjemploRed = useStoreRed((s) => s.idEjemploActivo);
  const problemasRed = useStoreRed((s) => s.problemasValidacion);
  const mostrarReporteRed = useStoreRed((s) => s.mostrarVistaReporte);
  const crearNuevaRed = useStoreRed((s) => s.crearNuevaRed);
  const cargarEjemploGaleriaRed = useStoreRed((s) => s.cargarEjemploGaleria);
  const autoOrganizarDisenoRed = useStoreRed((s) => s.autoOrganizarDiseno);
  const establecerReporteRed = useStoreRed(
    (s) => s.establecerMostrarVistaReporte,
  );
  const establecerNotifRed = useStoreRed((s) => s.establecerNotificacionLienzo);

  // HMM (Fase 2)
  const modeloHmm = useStoreHmm((s) => s.modelo);
  const idEjemploHmm = useStoreHmm((s) => s.idEjemploActivo);
  const problemasHmm = useStoreHmm((s) => s.problemasModelo);
  const problemasSeqHmm = useStoreHmm((s) => s.problemasSecuencia);
  const mostrarReporteHmm = useStoreHmm((s) => s.mostrarVistaReporte);
  const crearNuevoHmm = useStoreHmm((s) => s.crearNuevoHmm);
  const cargarEjemploGaleriaHmm = useStoreHmm((s) => s.cargarEjemploGaleriaHmm);
  const autoOrganizarCircular = useStoreHmm((s) => s.autoOrganizarCircular);
  const ejecutarProblemaHmm = useStoreHmm((s) => s.ejecutarProblemaHmm);
  const establecerReporteHmm = useStoreHmm(
    (s) => s.establecerMostrarVistaReporte,
  );
  const establecerNotifHmm = useStoreHmm((s) => s.establecerNotificacionLienzo);

  const esModuloHmm = decisionActual.modulo === 'hmm';
  const mostrarVistaReporte = esModuloHmm
    ? mostrarReporteHmm
    : mostrarReporteRed;
  const problemasActivos = esModuloHmm
    ? [...problemasHmm, ...problemasSeqHmm]
    : problemasRed;
  const modeloVacio = esModuloHmm
    ? modeloHmm.estados.length === 0
    : red.nodos.length === 0;

  const manejarCambioProblema = (nuevoTipo: TipoProblemaProbabilista) => {
    seleccionarTipoProblema(nuevoTipo, true);
    if (nuevoTipo !== 'inferencia-red-bayesiana') {
      const hmm = useStoreHmm.getState();
      if (
        hmm.problemasModelo.length === 0 &&
        hmm.problemasSecuencia.length === 0
      ) {
        hmm.ejecutarProblemaHmm(nuevoTipo);
      }
    }
  };

  const manejarGuardarJson = () => {
    if (esModuloHmm) {
      const json = serializarHmmJson(modeloHmm, 2);
      const nombre = `${modeloHmm.metadatos.id || 'modelo-hmm'}.json`;
      descargarArchivo(json, nombre, 'application/json');
      establecerNotifHmm({ tipo: 'exito', mensaje: `"${nombre}" guardado.` });
      return;
    }

    const json = serializarRedJson(red, 2);
    const nombre = `${red.metadatos.id || 'red-bayesiana'}.json`;
    descargarArchivo(json, nombre, 'application/json');
    establecerNotifRed({ tipo: 'exito', mensaje: `"${nombre}" guardado.` });
  };

  const manejarImportarArchivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      importarArchivoModeloJson(txt, f.name);
    } catch {
      const notif = {
        tipo: 'error' as const,
        mensaje: `Error al leer "${f.name}".`,
      };
      if (esModuloHmm) establecerNotifHmm(notif);
      else establecerNotifRed(notif);
    } finally {
      e.target.value = '';
    }
  };

  const manejarCambioEjemplo = (idSeleccionado: string) => {
    if (!idSeleccionado) return;
    if (esModuloHmm) {
      const sugerido = cargarEjemploGaleriaHmm(idSeleccionado);
      const problemaActual =
        tipoProblema === 'inferencia-red-bayesiana'
          ? (sugerido ?? 'evaluacion-hmm')
          : tipoProblema;
      ejecutarProblemaHmm(problemaActual);
    } else {
      cargarEjemploGaleriaRed(idSeleccionado);
    }
  };

  const manejarAlternarReporte = () => {
    if (esModuloHmm) {
      establecerReporteHmm(!mostrarReporteHmm);
    } else {
      establecerReporteRed(!mostrarReporteRed);
    }
  };

  return (
    <header className="ocultar-en-impresion flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3">
      {/* Lado izquierdo: Selector de problema, galería y errores */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={abrirSelectorProblema}
          title="Abrir selector de problemas"
          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 shrink-0"
        >
          {esModuloHmm ? (
            <Activity className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          ) : (
            <Network className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Problemas</span>
        </button>

        <select
          id="selector-tipo-problema"
          aria-label="Cambiar tipo de problema probabilista"
          value={tipoProblema}
          onChange={(e) =>
            manejarCambioProblema(e.target.value as TipoProblemaProbabilista)
          }
          className="h-7 max-w-[175px] sm:max-w-[215px] truncate rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900 focus:outline-none"
        >
          {CATALOGO_PROBLEMAS_PROBABILISTAS.map((p) => (
            <option key={p.tipoProblema} value={p.tipoProblema}>
              {p.modulo === 'red-bayesiana'
                ? 'Red Bayesiana (Eliminación)'
                : p.tipoProblema === 'evaluacion-hmm'
                  ? 'HMM: Evaluación (Forward)'
                  : p.tipoProblema === 'decodificacion-hmm'
                    ? 'HMM: Decodificación (Viterbi)'
                    : 'HMM: Aprendizaje (Baum-Welch)'}
            </option>
          ))}
        </select>

        <select
          id="selector-galeria-ejemplos"
          aria-label="Cargar ejemplo oficial de la galería"
          value={(esModuloHmm ? idEjemploHmm : idEjemploRed) ?? ''}
          onChange={(e) => manejarCambioEjemplo(e.target.value)}
          className="h-7 max-w-[140px] sm:max-w-[200px] truncate rounded-lg border border-slate-300 bg-white px-2 text-xs text-slate-700 hover:border-slate-400 focus:outline-none"
        >
          <option value="" disabled>
            Ejemplos...
          </option>
          {esModuloHmm
            ? CATALOGO_EJEMPLOS_HMM.map((ej) => (
                <option key={ej.id} value={ej.id}>
                  {ej.etiquetaMenu}
                </option>
              ))
            : CATALOGO_EJEMPLOS.map((ej) => (
                <option key={ej.id} value={ej.id}>
                  {ej.etiquetaMenu}
                </option>
              ))}
        </select>

        {problemasActivos.length > 0 && (
          <span
            title={problemasActivos.map((p) => p.mensaje).join('\n')}
            className="hidden sm:inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 border border-red-200"
          >
            <AlertCircle className="h-3 w-3" aria-hidden="true" />
            <span>
              {problemasActivos.length}{' '}
              {problemasActivos.length === 1 ? 'error' : 'errores'}
            </span>
          </span>
        )}
      </div>

      {/* Lado derecho: Acciones de archivo y vista */}
      <div className="flex items-center gap-1.5 shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={manejarImportarArchivo}
          className="sr-only"
          aria-label="Seleccionar archivo JSON"
        />

        <button
          type="button"
          onClick={esModuloHmm ? crearNuevoHmm : crearNuevaRed}
          title={esModuloHmm ? 'Nuevo HMM' : 'Nueva Red'}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FilePlus2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden md:inline">Nuevo</span>
        </button>

        <div className="inline-flex h-7 rounded-lg border border-slate-300 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importar JSON (Red Bayesiana o HMM)"
            className="inline-flex items-center gap-1 border-r border-slate-200 px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FileUp className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden sm:inline">Importar</span>
          </button>
          <button
            type="button"
            onClick={manejarGuardarJson}
            disabled={modeloVacio}
            title="Guardar modelo en JSON"
            className="inline-flex items-center gap-1 px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span className="hidden md:inline">Guardar</span>
          </button>
        </div>

        <button
          type="button"
          onClick={esModuloHmm ? autoOrganizarCircular : autoOrganizarDisenoRed}
          disabled={modeloVacio}
          title={esModuloHmm ? 'Organizar en círculo' : 'Organizar grafo'}
          className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span className="hidden lg:inline">Ordenar</span>
        </button>

        <button
          type="button"
          onClick={manejarAlternarReporte}
          disabled={modeloVacio}
          aria-label="Imprimir / Exportar Reporte"
          className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
            mostrarVistaReporte
              ? 'bg-slate-800 text-white hover:bg-slate-900'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{mostrarVistaReporte ? 'Volver' : 'Reporte'}</span>
        </button>
      </div>
    </header>
  );
}

