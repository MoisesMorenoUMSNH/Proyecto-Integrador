import type { RedBayesiana } from '../dominio/tipos';
import { formatearNumeroAcademico } from '../factor/operaciones';
import type { Factor } from '../factor/tipos';
import type { TrazaEliminacionVariables } from '../inferencia/tipos';

function renderizarTablaMarkdownFactor(
  factor: Factor,
  encabezadoValor: string,
  incluirCalculo: boolean,
): string {
  if (factor.variables.length === 0) {
    const valor = factor.filas[0]?.valor ?? 1;
    return `> **${factor.id}** = \`${formatearNumeroAcademico(valor)}\` *(factor constante escalar)*`;
  }

  const encabezados = [
    ...factor.variables,
    ...(incluirCalculo ? ['Cálculo'] : []),
    encabezadoValor,
  ];
  const separador = encabezados.map(() => '---');

  const lineas: string[] = [
    `| ${encabezados.join(' | ')} |`,
    `| ${separador.join(' | ')} |`,
  ];

  for (const fila of factor.filas) {
    const celdasVariables = factor.variables.map((v) =>
      String(fila.asignacion[v] ?? ''),
    );
    const celdaCalculo = incluirCalculo ? [`\`${fila.textoCalculo ?? ''}\``] : [];
    const celdaValor = formatearNumeroAcademico(fila.valor);
    lineas.push(`| ${[...celdasVariables, ...celdaCalculo, celdaValor].join(' | ')} |`);
  }

  return lineas.join('\n');
}

/**
 * Generador Puro de Reportes en Markdown para Manual de Usuario, Memoria Técnica y exportación.
 * Formatea la topología completa del DAG, tablas CPT y (cuando se proporciona) la traza completa
 * de 6 pasos de Eliminación de Variables incluyendo factores intermedios g_k y verificación Ground Truth.
 */
export function formatearReporteMarkdown(
  red: RedBayesiana,
  traza?: TrazaEliminacionVariables,
): string {
  const secciones: string[] = [];

  secciones.push(`# ${red.metadatos.titulo}`);

  const elementosMeta: string[] = [`- **ID:** \`${red.metadatos.id}\``];
  if (red.metadatos.dominio) {
    elementosMeta.push(`- **Dominio:** ${red.metadatos.dominio}`);
  }
  if (red.metadatos.autor) {
    elementosMeta.push(`- **Autor:** ${red.metadatos.autor}`);
  }
  elementosMeta.push(`- **Nodos:** ${red.nodos.length}`);
  secciones.push(elementosMeta.join('\n'));

  secciones.push('## 1. Variables y Estructura');
  const lineasDiccionario = [
    '| ID | Variable | Estados | Padres |',
    '| --- | --- | --- | --- |',
  ];
  for (const nodo of red.nodos) {
    const textoPadres = nodo.padres.length > 0 ? nodo.padres.join(', ') : '—';
    lineasDiccionario.push(
      `| \`${nodo.id}\` | ${nodo.nombre} | ${nodo.estados.join(', ')} | ${textoPadres} |`,
    );
  }
  secciones.push(lineasDiccionario.join('\n'));

  secciones.push('## 2. Tablas CPT');
  for (const nodo of red.nodos) {
    const titulo =
      nodo.padres.length > 0
        ? `### \`${nodo.id}\` (${nodo.nombre}) — $P(${nodo.id} \\mid ${nodo.padres.join(', ')})$`
        : `### \`${nodo.id}\` (${nodo.nombre}) — $P(${nodo.id})$`;

    const encabezados = [
      ...nodo.padres,
      ...nodo.estados.map((estado) => `${nodo.id}=${estado}`),
    ];
    const lineasTabla = [
      titulo,
      '',
      `| ${encabezados.join(' | ')} |`,
      `| ${encabezados.map(() => '---').join(' | ')} |`,
    ];

    for (const fila of nodo.cpt) {
      const valoresPadres = nodo.padres.map((padre) => fila.cuando[padre] ?? '');
      const probabilidades = nodo.estados.map((estado) =>
        formatearNumeroAcademico(fila.probabilidades[estado] ?? 0),
      );
      lineasTabla.push(`| ${[...valoresPadres, ...probabilidades].join(' | ')} |`);
    }
    secciones.push(lineasTabla.join('\n'));
  }

  if (!traza) {
    return `${secciones.join('\n\n')}\n`;
  }

  secciones.push('---');
  secciones.push('## 3. Eliminación de Variables');

  const entradasEvidencia = Object.entries(traza.paso1.evidencia);
  const textoEvidencia =
    entradasEvidencia.length > 0
      ? entradasEvidencia.map(([clave, valor]) => `${clave}=${valor}`).join(', ')
      : 'Ninguna (marginal)';

  secciones.push(
    [
      '### Paso 1. Consulta simbólica',
      `- **Consulta ($Q$):** \`${traza.paso1.variablesConsulta.join(', ')}\``,
      `- **Evidencia ($E$):** \`${textoEvidencia}\``,
      `- **Ocultas ($Y$):** \`${traza.paso1.todasVariablesOcultas.join(', ') || 'Ninguna'}\``,
      `- **Tipo:** ${traza.paso1.clasificacion.etiqueta}`,
      '',
      `$$${traza.paso1.latexSimbolico}$$`,
    ].join('\n'),
  );

  const idsPodados = traza.paso2.nodosPodados.map((nodo) => nodo.id);
  const lineasPaso2 = [
    '### Paso 2. Poda de variables',
    `- **Podadas:** ${idsPodados.length > 0 ? `\`${idsPodados.join(', ')}\`` : 'Ninguna'}`,
    `- **Activas:** \`${traza.paso2.nodosActivos.map((nodo) => nodo.id).join(', ')}\``,
    '',
    `$$${traza.paso2.latexSimbolicoReducido}$$`,
  ];
  if (
    traza.paso2.atajoMantaMarkov.aplicable &&
    traza.paso2.atajoMantaMarkov.latexProporcional
  ) {
    lineasPaso2.push(
      '',
      `> **Manta de Markov observada:** $$${traza.paso2.atajoMantaMarkov.latexProporcional}$$`,
    );
  }
  secciones.push(lineasPaso2.join('\n'));

  const bloquesPaso3 = ['### Paso 3. Factores iniciales'];
  for (const entrada of traza.paso3.entradas) {
    bloquesPaso3.push(
      `#### \`${entrada.factor.id}\` (${entrada.factor.etiquetaOrigen})`,
      renderizarTablaMarkdownFactor(entrada.factor, entrada.factor.id, false),
    );
  }
  secciones.push(bloquesPaso3.join('\n\n'));

  secciones.push(
    [
      '### Paso 4. Orden de eliminación',
      `- **Estrategia:** \`${traza.paso4.estrategia}\``,
      `- **Orden ($\\pi$):** \`${traza.paso4.ordenEliminacion.join(' → ') || '∅'}\``,
      `- **Ancho inducido:** ${traza.paso4.metricas.maxTamanoAlcanceFactorFormado} variable(s)`,
    ].join('\n'),
  );

  const bloquesPaso5 = ['### Paso 5. Eliminación suma-producto'];
  if (traza.paso5.subPasos.length === 0) {
    bloquesPaso5.push('_Sin variables ocultas activas por eliminar._');
  } else {
    for (const subPaso of traza.paso5.subPasos) {
      bloquesPaso5.push(
        [
          `#### Paso ${subPaso.etiquetaSubPaso}. Eliminar \`${subPaso.variable}\``,
          `- **Factores:** ${subPaso.etiquetasFactoresInvolucrados.map((etiqueta) => `\`${etiqueta}\``).join(', ')}`,
          `- **Multiplicaciones:** ${subPaso.multiplicaciones}`,
          '',
          `$$${subPaso.latexSimbolico}$$`,
          '',
          renderizarTablaMarkdownFactor(
            subPaso.nuevoFactor,
            subPaso.nuevoFactor.id,
            true,
          ),
        ].join('\n'),
      );
    }
  }
  secciones.push(bloquesPaso5.join('\n\n'));

  const bloquesPaso6 = [
    '### Paso 6. Normalización y posterior final',
    renderizarTablaMarkdownFactor(
      traza.paso6.factorNoNormalizado,
      'No normalizado',
      true,
    ),
    traza.paso6.esEvidenciaImposible
      ? '> **Evidencia imposible:** $P(\\mathbf{e}) = 0$.'
      : `- **$P(\\mathbf{e})$:** \`${formatearNumeroAcademico(traza.paso6.probabilidadEvidencia)}\`\n- **$\\alpha$:** \`${formatearNumeroAcademico(traza.paso6.alfa ?? 0)}\``,
    renderizarTablaMarkdownFactor(
      traza.paso6.factorPosterior,
      traza.paso6.factorPosterior.id,
      false,
    ),
  ];

  if (traza.paso6.verdadFundamental) {
    const vf = traza.paso6.verdadFundamental;
    bloquesPaso6.push(
      [
        '#### Verificación por enumeración',
        `- **Estado:** ${vf.verificado ? 'VERIFICADO' : 'DISCREPANCIA'} ($|\\Delta|_{\\max} = ${vf.diferenciaAbsolutaMaxima.toExponential(3)}$)`,
        `- **Multiplicaciones (VE vs. enumeración):** ${vf.multiplicacionesEliminacionVariables} vs. ${vf.multiplicacionesEnumeracion} (${vf.porcentajeAhorro.toFixed(1)}% ahorro)`,
      ].join('\n'),
    );
  }

  secciones.push(bloquesPaso6.join('\n\n'));

  return `${secciones.join('\n\n')}\n`;
}
