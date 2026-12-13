import { parsearDocumentoModeloJson } from '../nucleo';
import { useStoreHmm } from './store/useStoreHmm';
import { useStoreRed } from './store/useStoreRed';
import { useStoreSesion } from './store/useStoreSesion';

/**
 * Importa un archivo JSON detectando automáticamente si corresponde a una
 * Red Bayesiana (Fase 1) o a un Modelo Oculto de Markov (Fase 2),
 * actualizando el store correspondiente y cambiando al módulo adecuado.
 */
export function importarArchivoModeloJson(
  textoJson: string,
  nombreArchivo?: string,
): boolean {
  const resultado = parsearDocumentoModeloJson(textoJson);

  if (!resultado.exito) {
    const moduloActual = useStoreSesion.getState().decisionActual.modulo;
    const mensaje = `No se pudo importar${nombreArchivo ? ` "${nombreArchivo}"` : ' el archivo JSON'}: ${resultado.errores[0]?.mensaje ?? 'formato inválido'}`;
    if (moduloActual === 'red-bayesiana') {
      useStoreRed.getState().establecerNotificacionLienzo({
        tipo: 'error',
        mensaje,
      });
    } else {
      useStoreHmm.getState().establecerNotificacionLienzo({
        tipo: 'error',
        mensaje,
      });
    }
    return false;
  }

  if (resultado.valor.tipoModelo === 'red-bayesiana') {
    const ok = useStoreRed
      .getState()
      .importarTextoJson(textoJson, nombreArchivo);
    if (ok) {
      useStoreSesion
        .getState()
        .seleccionarTipoProblema('inferencia-red-bayesiana', true);
    }
    return ok;
  }

  const problemaSugerido = useStoreHmm
    .getState()
    .cargarModeloHmmImportado(resultado.valor.modelo, nombreArchivo);
  useStoreSesion.getState().seleccionarTipoProblema(problemaSugerido, true);
  useStoreHmm.getState().ejecutarProblemaHmm(problemaSugerido);
  return true;
}
