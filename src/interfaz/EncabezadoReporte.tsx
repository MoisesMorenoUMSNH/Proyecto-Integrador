import { ArrowLeft, Download, Printer } from 'lucide-react';

interface PropiedadesEncabezadoReporte {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly onVolver: () => void;
  readonly onDescargarMd: () => void;
}

/**
 * Barra de acciones de impresión/exportación y encabezado limpio compartido entre reportes.
 */
export function EncabezadoReporte({
  titulo,
  subtitulo,
  onVolver,
  onDescargarMd,
}: PropiedadesEncabezadoReporte) {
  return (
    <>
      <div className="ocultar-en-impresion flex items-center justify-between border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver al editor</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDescargarMd}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Descargar .MD</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-xs"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      <div className="border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-950">
          {titulo}
        </h1>
        <p className="mt-1 text-xs text-slate-600">{subtitulo}</p>
      </div>
    </>
  );
}
