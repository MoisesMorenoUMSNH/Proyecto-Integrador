//Autor Cesar Ambris 

import { formatearNumeroAcademico } from '../factor/operaciones';
import type {
  ModeloHMM,
  TrazaBaumWelchHmm,
  TrazaEvaluacionHmm,
  TrazaViterbiHmm,
} from '../hmm/tipos';

export type EjecucionReporteHmm =
  | { readonly tipo: 'evaluacion'; readonly traza: TrazaEvaluacionHmm }
  | { readonly tipo: 'decodificacion'; readonly traza: TrazaViterbiHmm }
  | { readonly tipo: 'aprendizaje'; readonly traza: TrazaBaumWelchHmm };

function renderizarMatricesParametros(modelo: ModeloHMM): string[] {
  const bloques: string[] = [];

  // Vector pi
  const encPi = modelo.estados.map((e) => `π(${e.id})`);
  const valPi = modelo.pi.map((v) => formatearNumeroAcademico(v));
  bloques.push(
    '### Distribución Inicial ($\\pi$)',
    [
      `| ${encPi.join(' | ')} |`,
      `| ${encPi.map(() => '---').join(' | ')} |`,
      `| ${valPi.join(' | ')} |`,
    ].join('\n'),
  );

  // Matriz A
  const encA = ['Estado \\rightarrow', ...modelo.estados.map((e) => e.id)];
  const filasA = modelo.estados.map((origen, i) => {
    const celdas = modelo.A[i]!.map((v) => formatearNumeroAcademico(v));
    return `| \`${origen.id}\` | ${celdas.join(' | ')} |`;
  });
  bloques.push(
    '### Matriz de Transición ($A = [a_{ij}]$)',
    [
      `| ${encA.join(' | ')} |`,
      `| ${encA.map(() => '---').join(' | ')} |`,
      ...filasA,
    ].join('\n'),
  );

  // Matriz B
  const encB = ['Estado \\downarrow / O \\rightarrow', ...modelo.simbolos.map((s) => s.id)];
  const filasB = modelo.estados.map((estado, i) => {
    const celdas = modelo.B[i]!.map((v) => formatearNumeroAcademico(v));
    return `| \`${estado.id}\` | ${celdas.join(' | ')} |`;
  });
  bloques.push(
    '### Matriz de Emisión ($B = [b_i(v_k)]$)',
    [
      `| ${encB.join(' | ')} |`,
      `| ${encB.map(() => '---').join(' | ')} |`,
      ...filasB,
    ].join('\n'),
  );

  return bloques;
}

/**
 * Generador puro de reportes académicos en Markdown para Modelos Ocultos de Markov (HMM).
 * Incluye parámetros (π, A, B), secuencia observada, algoritmo seleccionado automáticamente
 * y traza completa paso a paso para Evaluación (Forward/Backward), Decodificación (Viterbi)
 * o Aprendizaje (Baum-Welch).
 */
export function formatearReporteHmmMarkdown(
  modelo: ModeloHMM,
  ejecucion?: EjecucionReporteHmm,
): string {
  const secciones: string[] = [];

  secciones.push(`# ${modelo.metadatos.titulo}`);

  const meta: string[] = [
    `- **ID:** \`${modelo.metadatos.id}\``,
    ...(modelo.metadatos.dominio ? [`- **Dominio:** ${modelo.metadatos.dominio}`] : []),
    ...(modelo.metadatos.autor ? [`- **Autor:** ${modelo.metadatos.autor}`] : []),
    `- **Estados ocultos ($N$):** ${modelo.estados.length}`,
    `- **Símbolos ($M$):** ${modelo.simbolos.length}`,
  ];
  secciones.push(meta.join('\n'));

  secciones.push('## 1. Parámetros $\\lambda = (A, B, \\pi)$');
  secciones.push(
    [
      '### Estados ocultos ($S$) y alfabeto ($V$)',
      '| Tipo | ID | Nombre |',
      '| --- | --- | --- |',
      ...modelo.estados.map((e) => `| Estado | \`${e.id}\` | ${e.nombre} |`),
      ...modelo.simbolos.map((s) => `| Símbolo | \`${s.id}\` | ${s.nombre} |`),
    ].join('\n'),
  );
  secciones.push(...renderizarMatricesParametros(modelo));

  if (!ejecucion) {
    return `${secciones.join('\n\n')}\n`;
  }

  const decision = ejecucion.traza.decisionAlgoritmo;
  const observaciones =
    ejecucion.tipo === 'evaluacion'
      ? ejecucion.traza.forward.observaciones
      : ejecucion.traza.observaciones;

  secciones.push('---');
  secciones.push('## 2. Problema y Secuencia');
  secciones.push(
    [
      `- **Problema:** ${decision.tituloProblema}`,
      `- **Algoritmo:** ${decision.nombreAlgoritmo}`,
      `- **Secuencia $O$ ($T = ${observaciones.length}$):** \`[${observaciones.join(', ')}]\``,
      '',
      `$$${decision.formulaObjetivoLatex}$$`,
    ].join('\n'),
  );

  if (ejecucion.tipo === 'evaluacion') {
    const { forward, backward, probabilidad, logProbabilidad, verificacion } =
      ejecucion.traza;

    const encF = ['t', 'O_t', ...modelo.estados.map((e) => `α_t(${e.id})`), 'c_t'];
    const filasF = forward.pasos.map((p) => {
      const vals = p.celdas.map((c) => formatearNumeroAcademico(c.valor));
      return `| ${p.t} | \`${p.idObservacion}\` | ${vals.join(' | ')} | ${formatearNumeroAcademico(p.factorEscala)} |`;
    });
    secciones.push(
      '### Tabla Forward ($\\alpha_t(i)$)',
      [
        `| ${encF.join(' | ')} |`,
        `| ${encF.map(() => '---').join(' | ')} |`,
        ...filasF,
      ].join('\n'),
    );

    const encB = ['t', 'O_t', ...modelo.estados.map((e) => `β_t(${e.id})`)];
    const filasB = backward.pasos.map((p) => {
      const vals = p.celdas.map((c) => formatearNumeroAcademico(c.valor));
      return `| ${p.t} | \`${p.idObservacion}\` | ${vals.join(' | ')} |`;
    });
    secciones.push(
      '### Tabla Backward ($\\beta_t(i)$)',
      [
        `| ${encB.join(' | ')} |`,
        `| ${encB.map(() => '---').join(' | ')} |`,
        ...filasB,
      ].join('\n'),
    );

    secciones.push(
      [
        '### Resultado final',
        `- **$P(O \\mid \\lambda)$:** \`${formatearNumeroAcademico(probabilidad)}\``,
        `- **$\\ln P(O \\mid \\lambda)$:** \`${Number.isFinite(logProbabilidad) ? logProbabilidad.toFixed(6) : '-Infinity'}\``,
        `- **Forward vs. Backward:** ${verificacion.coincideForwardBackward ? 'VERIFICADA' : 'DISCREPANCIA'} ($|\\Delta| = ${verificacion.diferenciaForwardBackward.toExponential(3)}$)`,
        ...(verificacion.verdadFundamental
          ? [
              `- **Enumeración (${verificacion.verdadFundamental.rutasEnumeradas} rutas):** ${verificacion.verdadFundamental.verificado ? 'VERIFICADA' : 'DISCREPANCIA'} ($|\\Delta| = ${verificacion.verdadFundamental.diferenciaAbsoluta.toExponential(3)}$)`,
            ]
          : []),
      ].join('\n'),
    );
  } else if (ejecucion.tipo === 'decodificacion') {
    const traza = ejecucion.traza;
    const encV = [
      't',
      'O_t',
      ...modelo.estados.map((e) => `δ_t(${e.id}) / ψ_t(${e.id})`),
    ];
    const filasV = traza.pasos.map((p) => {
      const celdas = p.celdas.map(
        (c) => `${formatearNumeroAcademico(c.delta)} (${c.idEstadoPrevio ?? '0'})`,
      );
      return `| ${p.t} | \`${p.idObservacion}\` | ${celdas.join(' | ')} |`;
    });
    secciones.push(
      '### Tabla Trellis Viterbi ($\\delta_t(j)$ y $\\psi_t(j)$)',
      [
        `| ${encV.join(' | ')} |`,
        `| ${encV.map(() => '---').join(' | ')} |`,
        ...filasV,
      ].join('\n'),
    );

    secciones.push(
      [
        '### Resultado final',
        `- **$Q^*$:** \`${traza.secuenciaOptima.ids.join(' → ')}\``,
        `- **$P^*$:** \`${formatearNumeroAcademico(traza.probabilidadOptima)}\``,
        `- **$\\ln P^*$:** \`${Number.isFinite(traza.logProbabilidadOptima) ? traza.logProbabilidadOptima.toFixed(6) : '-Infinity'}\``,
        `- **$P(Q^* \\mid O, \\lambda)$:** \`${formatearNumeroAcademico(traza.probabilidadCondicionalOptima)}\``,
        ...(traza.verificacion
          ? [
              `- **Enumeración (${traza.verificacion.rutasEnumeradas} rutas):** ${traza.verificacion.verificado ? 'VERIFICADA' : 'DISCREPANCIA'}`,
            ]
          : []),
      ].join('\n'),
    );
  } else {
    const traza = ejecucion.traza;
    const encH = ['Iteración', 'P(O | λ)', 'ln P(O | λ)', 'Δ ln P'];
    const filasH = traza.historialVerosimilitud.map((p) => {
      const deltaTxt =
        p.deltaLogProbabilidad === null ? '—' : p.deltaLogProbabilidad.toExponential(4);
      return `| ${p.iteracion} | ${formatearNumeroAcademico(p.probabilidad)} | ${Number.isFinite(p.logProbabilidad) ? p.logProbabilidad.toFixed(6) : '-Infinity'} | ${deltaTxt} |`;
    });

    secciones.push(
      '### Convergencia Baum-Welch (EM)',
      [
        `- **Iteraciones:** ${traza.iteraciones.length} / ${traza.configuracion.maxIteraciones} (tol. ${traza.configuracion.tolerancia.toExponential(1)})`,
        `- **Parada:** \`${traza.motivoParada}\` · **Monotonicidad:** ${traza.esMonotona ? 'Sí' : 'No'}`,
        '',
        `| ${encH.join(' | ')} |`,
        `| ${encH.map(() => '---').join(' | ')} |`,
        ...filasH,
      ].join('\n'),
    );

    const ultimaIter = traza.iteraciones[traza.iteraciones.length - 1];
    if (ultimaIter) {
      const encG = ['t', 'O_t', ...modelo.estados.map((e) => `γ_t(${e.id})`)];
      const filasG = ultimaIter.gamma.map((fila, idxT) => {
        const vals = fila.map((v) => formatearNumeroAcademico(v));
        return `| ${idxT + 1} | \`${traza.observaciones[idxT]}\` | ${vals.join(' | ')} |`;
      });
      secciones.push(
        `### Ocupación esperada $\\gamma_t(i)$ (Iteración ${ultimaIter.iteracion})`,
        [
          `| ${encG.join(' | ')} |`,
          `| ${encG.map(() => '---').join(' | ')} |`,
          ...filasG,
        ].join('\n'),
      );
    }

    secciones.push('## 3. Parámetros Aprendidos $\\lambda^*$');
    secciones.push(...renderizarMatricesParametros(traza.modeloAprendido));
  }

  return `${secciones.join('\n\n')}\n`;
}
