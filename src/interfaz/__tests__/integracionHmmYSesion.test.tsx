// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import ej01Crudo from '../../../ejemplos/01-ciberseguridad-3-nodos.json?raw';
import hmm02Crudo from '../../../ejemplos/hmm-02-ciberseguridad-ids-3-estados.json?raw';
import { CATALOGO_EJEMPLOS_HMM } from '../catalogoEjemplos';
import { SelectorProblemaModal } from '../SelectorProblemaModal';
import { PanelResolucionHmm } from '../hmm/PanelResolucionHmm';
import { VistaReporteHmm } from '../hmm/VistaReporteHmm';
import { importarArchivoModeloJson } from '../importarDocumento';
import { useStoreHmm } from '../store/useStoreHmm';
import { useStoreSesion } from '../store/useStoreSesion';

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  useStoreSesion.setState({
    tipoProblema: 'inferencia-red-bayesiana',
    mostrarSelectorProblema: true,
  });
  useStoreSesion.getState().seleccionarTipoProblema('inferencia-red-bayesiana', false);
  useStoreHmm.getState().cargarEjemploGaleriaHmm(CATALOGO_EJEMPLOS_HMM[0]!.id);
});

describe('Integración de sesión, stores HMM, importación unificada y UI', () => {
  it('asigna automáticamente el algoritmo adecuado para cada uno de los 4 problemas', () => {
    const sesion = useStoreSesion.getState();
    expect(sesion.mostrarSelectorProblema).toBe(true);

    sesion.seleccionarTipoProblema('evaluacion-hmm');
    expect(useStoreSesion.getState().decisionActual.algoritmo).toBe('forward');
    expect(useStoreSesion.getState().mostrarSelectorProblema).toBe(false);

    sesion.seleccionarTipoProblema('decodificacion-hmm');
    expect(useStoreSesion.getState().decisionActual.algoritmo).toBe('viterbi');

    sesion.seleccionarTipoProblema('aprendizaje-hmm');
    expect(useStoreSesion.getState().decisionActual.algoritmo).toBe('baum-welch');

    sesion.seleccionarTipoProblema('inferencia-red-bayesiana');
    expect(useStoreSesion.getState().decisionActual.algoritmo).toBe(
      'eliminacion-variables',
    );
  });

  it('permite editar estados/símbolos en useStoreHmm y conserva λ^(0) hasta aplicar λ*', () => {
    const store = useStoreHmm.getState();

    // Cargar todos los ejemplos oficiales HMM
    for (const ej of CATALOGO_EJEMPLOS_HMM) {
      store.cargarEjemploGaleriaHmm(ej.id);
      expect(useStoreHmm.getState().problemasModelo).toEqual([]);
      expect(useStoreHmm.getState().problemasSecuencia).toEqual([]);
    }

    // Volver al primer ejemplo y probar edición de estados y símbolos
    store.cargarEjemploGaleriaHmm(CATALOGO_EJEMPLOS_HMM[0]!.id);
    expect(store.agregarEstado().exito).toBe(true);
    expect(useStoreHmm.getState().modelo.estados).toHaveLength(3);
    expect(useStoreHmm.getState().problemasModelo).toEqual([]);

    expect(store.agregarSimbolo('Nadar').exito).toBe(true);
    expect(useStoreHmm.getState().modelo.simbolos).toHaveLength(4);
    expect(useStoreHmm.getState().problemasModelo).toEqual([]);

    expect(useStoreHmm.getState().eliminarSimbolo('Nadar').exito).toBe(true);
    expect(useStoreHmm.getState().eliminarEstado('S3').exito).toBe(true);

    // Ejecutar Baum-Welch: λ^(0) permanece intacto antes de pulsar Aplicar λ*
    const modeloAntes = structuredClone(useStoreHmm.getState().modelo);
    useStoreHmm
      .getState()
      .establecerSecuenciaObservaciones([
        'Pasear',
        'Pasear',
        'Comprar',
        'Limpiar',
        'Limpiar',
      ]);
    expect(useStoreHmm.getState().ejecutarProblemaHmm('aprendizaje-hmm')).toBe(
      true,
    );

    const trazaBw = useStoreHmm.getState().trazaBaumWelch;
    expect(trazaBw).not.toBeNull();
    expect(useStoreHmm.getState().modelo).toEqual(modeloAntes);

    expect(useStoreHmm.getState().aplicarParametrosAprendidos()).toBe(true);
    expect(useStoreHmm.getState().modelo).toEqual(trazaBw!.modeloAprendido);
  });

  it('detecta e importa automáticamente JSONs de Red Bayesiana y de HMM', () => {
    expect(importarArchivoModeloJson(hmm02Crudo, 'ids.json')).toBe(true);
    expect(useStoreSesion.getState().decisionActual.modulo).toBe('hmm');
    expect(useStoreHmm.getState().modelo.metadatos.id).toBe(
      'hmm-ciberseguridad-ids-3-estados',
    );

    expect(importarArchivoModeloJson(ej01Crudo, 'phishing.json')).toBe(true);
    expect(useStoreSesion.getState().decisionActual.modulo).toBe(
      'red-bayesiana',
    );
  });

  it('renderiza SelectorProblemaModal, PanelResolucionHmm y VistaReporteHmm', () => {
    render(<SelectorProblemaModal />);
    expect(screen.getByText('Seleccionar problema')).toBeTruthy();

    fireEvent.click(screen.getByText('Decodificación de Estados (HMM)'));
    expect(useStoreSesion.getState().tipoProblema).toBe('decodificacion-hmm');
    expect(useStoreSesion.getState().mostrarSelectorProblema).toBe(false);
    cleanup();

    useStoreHmm.getState().ejecutarProblemaHmm('decodificacion-hmm');
    render(<PanelResolucionHmm />);
    expect(screen.getByText('Algoritmo de Viterbi')).toBeTruthy();
    expect(screen.getByText('Secuencia Óptima Q*')).toBeTruthy();
    cleanup();

    render(<VistaReporteHmm />);
    expect(
      screen.getByText(useStoreHmm.getState().modelo.metadatos.titulo),
    ).toBeTruthy();
    expect(screen.getByText('Imprimir / PDF')).toBeTruthy();
  });
});
