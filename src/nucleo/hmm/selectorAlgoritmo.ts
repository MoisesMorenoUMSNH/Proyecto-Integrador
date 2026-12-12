import type {
  DecisionAlgoritmo,
  TipoProblemaProbabilista,
} from './tipos';

/**
 * Catálogo de los 4 problemas del sistema junto con el algoritmo asignado
 * automáticamente y su ecuación objetivo.
 */
export const CATALOGO_PROBLEMAS_PROBABILISTAS: readonly DecisionAlgoritmo[] = [
  {
    tipoProblema: 'inferencia-red-bayesiana',
    modulo: 'red-bayesiana',
    tituloProblema: 'Inferencia en Red Bayesiana',
    preguntaClave: 'Calcula P(Q | E = e) en un grafo causal acíclico.',
    algoritmo: 'eliminacion-variables',
    nombreAlgoritmo: 'Eliminación de Variables',
    formulaObjetivoLatex:
      'P(\\mathbf{Q} \\mid \\mathbf{e}) = \\alpha \\sum_{\\mathbf{H}} \\prod_{i} P(X_i \\mid \\text{Pa}(X_i))',
    complejidadTemporal: 'O(N · d^{w+1})',
    justificacion:
      'Factoriza la conjunta por nodos y suma variables ocultas sin enumerar toda la tabla.',
  },
  {
    tipoProblema: 'evaluacion-hmm',
    modulo: 'hmm',
    tituloProblema: 'Evaluación de Secuencia (HMM)',
    preguntaClave: 'Calcula la probabilidad P(O | λ) de una secuencia observada.',
    algoritmo: 'forward',
    nombreAlgoritmo: 'Algoritmo Forward (+ Backward)',
    formulaObjetivoLatex: 'P(O \\mid \\lambda) = \\sum_{i=1}^{N} \\alpha_T(i)',
    complejidadTemporal: 'O(N² · T)',
    justificacion:
      'Calcula P(O | λ) acumulando α_t(i) paso a paso en O(N²·T) en lugar de enumerar N^T rutas.',
  },
  {
    tipoProblema: 'decodificacion-hmm',
    modulo: 'hmm',
    tituloProblema: 'Decodificación de Estados (HMM)',
    preguntaClave: 'Halla la secuencia de estados ocultos más probable Q* dada O.',
    algoritmo: 'viterbi',
    nombreAlgoritmo: 'Algoritmo de Viterbi',
    formulaObjetivoLatex: 'Q^* = \\arg\\max_{Q} P(Q, O \\mid \\lambda)',
    complejidadTemporal: 'O(N² · T)',
    justificacion:
      'Maximiza rutas parciales δ_t(j) y guarda punteros ψ_t(j) para reconstruir Q* global.',
  },
  {
    tipoProblema: 'aprendizaje-hmm',
    modulo: 'hmm',
    tituloProblema: 'Aprendizaje de Parámetros (HMM)',
    preguntaClave: 'Ajusta π, A y B para maximizar P(O | λ) dada una secuencia O.',
    algoritmo: 'baum-welch',
    nombreAlgoritmo: 'Algoritmo de Baum-Welch (EM)',
    formulaObjetivoLatex: '\\lambda^* = \\arg\\max_{\\lambda} P(O \\mid \\lambda)',
    complejidadTemporal: 'O(K · N² · T)',
    justificacion:
      'Alterna Forward-Backward (Paso E) y reestimación de π, A y B (Paso M) hasta converger.',
  },
];

const DECISION_POR_PROBLEMA = new Map<TipoProblemaProbabilista, DecisionAlgoritmo>(
  CATALOGO_PROBLEMAS_PROBABILISTAS.map((decision) => [decision.tipoProblema, decision]),
);

/**
 * Devuelve la ficha técnica del algoritmo asignado automáticamente al problema elegido.
 */
export function seleccionarAlgoritmoPorProblema(
  tipoProblema: TipoProblemaProbabilista,
): DecisionAlgoritmo {
  const decision = DECISION_POR_PROBLEMA.get(tipoProblema);
  if (!decision) {
    throw new Error(`Tipo de problema probabilista desconocido: "${String(tipoProblema)}".`);
  }
  return decision;
}
