import { create } from 'zustand';
import {
  seleccionarAlgoritmoPorProblema,
  type DecisionAlgoritmo,
  type TipoProblemaProbabilista,
} from '../../nucleo';

interface EstadoStoreSesion {
  readonly tipoProblema: TipoProblemaProbabilista;
  readonly decisionActual: DecisionAlgoritmo;
  readonly mostrarSelectorProblema: boolean;

  seleccionarTipoProblema: (
    tipo: TipoProblemaProbabilista,
    cerrarSelector?: boolean,
  ) => void;
  abrirSelectorProblema: () => void;
  cerrarSelectorProblema: () => void;
}

export const useStoreSesion = create<EstadoStoreSesion>((set) => ({
  tipoProblema: 'inferencia-red-bayesiana',
  decisionActual: seleccionarAlgoritmoPorProblema('inferencia-red-bayesiana'),
  mostrarSelectorProblema: true,

  seleccionarTipoProblema: (tipo, cerrarSelector = true) => {
    set((previo) => ({
      tipoProblema: tipo,
      decisionActual: seleccionarAlgoritmoPorProblema(tipo),
      mostrarSelectorProblema: cerrarSelector ? false : previo.mostrarSelectorProblema,
    }));
  },

  abrirSelectorProblema: () => {
    set({ mostrarSelectorProblema: true });
  },

  cerrarSelectorProblema: () => {
    set({ mostrarSelectorProblema: false });
  },
}));
