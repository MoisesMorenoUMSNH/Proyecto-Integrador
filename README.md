# Sistema de Modelado e Inferencia: Redes Bayesianas y Modelos Ocultos de Markov (HMM)

> **Materia:** Modelos Probabilistas  
> **Institución:** Facultad de Ingeniería Eléctrica (FIE) · Universidad Michoacana de San Nicolás de Hidalgo (UMSNH)  
> **Profesor:** Mauricio Rene Reyes Gutierrez

---

## 1. Descripción del Proyecto

Aplicación web estática (React + TypeScript + Vite) para el **modelado gráfico, validación estocástica e inferencia exacta** en dos módulos integrados: **Redes Bayesianas discretas (Fase 1)** y **Modelos Ocultos de Markov (HMM, Fase 2)**.

Al iniciar una sesión, el sistema presenta un selector unificado con los 4 problemas fundamentales del curso, **asigna automáticamente el algoritmo adecuado** y permite alternar entre módulos desde la barra superior sin perder el modelo editado.

### Alcance y Capacidades Principales

* **Selector Inicial de Problema y Decisión Automática de Algoritmo:** Elige entre Inferencia en Red Bayesiana o los tres problemas clásicos de HMM (Evaluación, Decodificación y Aprendizaje), mostrando el algoritmo seleccionado y su justificación matemática.
* **Módulo de Redes Bayesianas (Fase 1):**
  * Modelado gráfico interactivo sobre DAG (`3` a `10` nodos) con detección de ciclos en tiempo real (DFS), soporte para variables binarias y multivaluadas, y validación de CPT ($\sum P = 1.0 \pm 10^{-6}$).
  * Inferencia exacta por **Eliminación de Variables en 6 pasos** con poda de variables irrelevantes, análisis de Manta de Markov $MB(X)$, heurísticas de ordenamiento (`Min-Fill`, `Min-Degree`, `Práctico de clase`, `Manual`) y verificación por **Enumeración Completa** ($|P_{VE} - P_{Enum}| < 10^{-12}$).
* **Módulo de Modelos Ocultos de Markov (Fase 2):**
  * Edición matricial y validación estricta de estados ocultos ($2 \le N \le 10$), alfabeto de emisión ($2 \le M \le 12$), vector inicial $\pi$, matriz de transición $A$, matriz de emisión $B$ y secuencia observada $O$ ($1 \le T \le 50$) bajo la notación clásica de Rabiner ($t = 1, \dots, T$).
  * Grafo de estados de Markov interactivo con soporte para ciclos, aristas bidireccionales, auto-bucles ($S_i \to S_i$), ocultamiento opcional de transiciones nulas ($a_{ij} = 0$) y resaltado de la ruta óptima $Q^*$.
  * **Problema 1 — Evaluación:** Algoritmo **Forward** (con escalamiento $c_t$ y verificación cruzada con **Backward** y enumeración exhaustiva para secuencias cortas).
  * **Problema 2 — Decodificación:** Algoritmo de **Viterbi** (en espacio directo y logarítmico $\ln \delta$) con reconstrucción por *backtracking*.
  * **Problema 3 — Aprendizaje:** Algoritmo de **Baum-Welch (EM)** con seguimiento de convergencia ($\gamma_t$, $\xi_t$, $|\Delta \ln P| < 10^{-6}$), preservación del modelo inicial $\lambda^{(0)}$ y botón para aplicar los parámetros aprendidos $\lambda^*$.
* **Persistencia Unificada y Reportes:** Importación automática de archivos JSON (detecta si el documento es Red Bayesiana o HMM mediante esquemas Zod v4), descarga de memoria de cálculo en Markdown y vistas imprimibles en A4 (`@media print`).

---

## 2. Enlace a Despliegue en Línea

La aplicación está configurada con rutas relativas (`base: './'`) y se compila como un sitio estático puro optimizado para alojarse en **GitHub Pages**. El despliegue se ejecuta de manera automatizada mediante el flujo de trabajo de integración continua de GitHub Actions (`.github/workflows/despliegue.yml`) tras cada confirmación en la rama `main`.

> 🌐 **Despliegue Público Oficial en GitHub Pages:**  
> [https://moisesmorenoumsnh.github.io/Proyecto-Integrador/](https://moisesmorenoumsnh.github.io/Proyecto-Integrador/)

---

## 3. Requisitos de Ejecución

Para clonar, compilar y ejecutar el proyecto en entornos locales (GNU/Linux, macOS o Windows):

* **Node.js:** Versión `>= 20.0.0` (recomendado LTS `>= 22.12.0`).
* **pnpm:** Versión `>= 9.0.0` (recomendado `9.x` o `10.x` para gestión determinista de dependencias).
* **Navegador Web Moderno:** Google Chrome, Chromium, Mozilla Firefox, Microsoft Edge o Safari con compatibilidad ECMAScript 2022+.

---

## 4. Comandos de Instalación y Uso

Todas las tareas de desarrollo, verificación y compilación se gestionan con `pnpm`:

```bash
# 1. Clonar el repositorio y acceder a la raíz del proyecto
git clone https://github.com/MoisesMorenoUMSNH/Proyecto-Integrador
cd Proyecto-Integrador

# 2. Instalar dependencias exactas usando el bloqueo determinista de pnpm
pnpm install

# 3. Iniciar servidor de desarrollo local (http://localhost:5173)
pnpm dev

# 4. Verificar tipos estrictos (TypeScript) y ejecutar la suite de pruebas (Vitest: 7 archivos / 46 pruebas)
pnpm typecheck
pnpm test

# 5. Compilar para producción (genera artefactos estáticos en dist/)
pnpm build

# 6. Previsualizar localmente la compilación de producción (http://localhost:4173)
pnpm preview
```

---

## 5. Arquitectura del Software

El sistema separa estrictamente la lógica matemática pura (`/src/nucleo`, sin acoplamiento a React o DOM) de la capa de interfaz (`/src/interfaz`):

```text
src/
├── nucleo/                        # Motor matemático puro (TypeScript estricto, 0% DOM/React)
│   ├── dominio/                   # Modelos inmutables de Red Bayesiana, CPTs y validadores
│   ├── factor/                    # Álgebra de factores, producto-suma y formateo académico
│   ├── grafo/                     # DFS de aciclicidad, poda ancestral, Manta de Markov y clasificación
│   ├── inferencia/                # Eliminación de Variables (6 pasos), heurísticas y enumeración completa
│   ├── hmm/                       # Motor HMM puro (Forward, Backward, Viterbi, Baum-Welch, validadores y selector)
│   ├── persistencia/              # Esquemas Zod v4 retrocompatibles (RB + HMM), serializador y reportes Markdown
│   └── __tests__/                 # Pruebas numéricas y de regresión en Vitest
└── interfaz/                      # Capa visual SPA (React 19, Zustand 5, React Flow 12, KaTeX, Tailwind CSS 4)
    ├── store/                     # Stores desacoplados: useStoreSesion.ts, useStoreRed.ts, useStoreHmm.ts
    ├── estilos/                   # Tokens visuales y reglas de impresión A4 (@media print)
    ├── SelectorProblemaModal.tsx  # Selector inicial unificado de problema con asignación automática
    ├── BarraSuperior.tsx          # Cambio de problema en caliente, galería, importar/guardar JSON y reporte
    ├── EncabezadoReporte.tsx      # Barra de exportación .MD / impresión A4 compartida
    ├── NotificacionFlotante.tsx   # Avisos flotantes compartidos entre lienzos
    ├── importarDocumento.ts       # Autodetección JSON (Red Bayesiana o HMM) y enrutamiento al módulo
    ├── LienzoGrafo.tsx            # Lienzo DAG interactivo (Red Bayesiana)
    ├── NodoGrafo.tsx              # Nodo visual de Red Bayesiana
    ├── PanelEditor.tsx            # Editor lateral de nodos, padres Pa(X) y CPTs
    ├── PanelInferencia.tsx        # Constructor de consultas P(Q | E) y distribución posterior
    ├── ModalPasosRed.tsx          # Visor modal paso a paso de los 6 pasos de Eliminación de Variables
    ├── VistaReporte.tsx           # Reporte imprimible A4 de Redes Bayesianas
    ├── hmm/                       # Interfaz completa HMM (PanelEditorHmm, LienzoHmm, AristaTransicionHmm,
    │                              #   NodoEstadoHmm, TablaMatrizEstocastica, EditorSecuenciaHmm,
    │                              #   PanelResolucionHmm, TablasTrazaHmm, ModalTrazaHmm, VistaReporteHmm)
    └── __tests__/                 # Pruebas de integración de sesión, stores e interfaz (jsdom + Testing Library)
```

### Garantías del Núcleo Matemático
1. **Precisión en 64 bits:** Los cálculos se efectúan en punto flotante IEEE 754 de 64 bits; la interfaz y reportes formatean los resultados sin alterar el estado interno.
2. **Estabilidad frente a Underflow:** Forward/Backward aplica escalamiento por paso $c_t = 1 / \sum_i \alpha_t(i)$ manteniendo exactitud para $\ln P(O \mid \lambda)$ y valores $\alpha_t$ comparables a mano en secuencias cortas; Viterbi soporta cálculo directo y en espacio logarítmico $\ln \delta$.
3. **Preservación de $\lambda^{(0)}$:** Al entrenar con Baum-Welch, los parámetros originales del editor permanecen intactos mientras se inspeccionan iteraciones y tablas hasta pulsar **"Aplicar parámetros aprendidos ($\lambda^*$)"**.

---

## 6. Algoritmos Implementados

### Asignación Automática Problema $\to$ Algoritmo

| Problema seleccionado | Módulo | Algoritmo asignado automáticamente | Ecuación objetivo |
| :--- | :--- | :--- | :--- |
| **Inferencia en Red Bayesiana** | Red Bayesiana | Eliminación de Variables | $P(\mathbf{Q} \mid \mathbf{e}) = \alpha \sum_{\mathbf{H}} \prod_i P(X_i \mid \text{Pa}(X_i))$ |
| **Evaluación de Secuencia (HMM)** | HMM | Algoritmo Forward (+ Backward) | $P(O \mid \lambda) = \sum_{i=1}^{N} \alpha_T(i)$ |
| **Decodificación de Estados (HMM)** | HMM | Algoritmo de Viterbi | $Q^* = \arg\max_Q P(Q, O \mid \lambda)$ |
| **Aprendizaje de Parámetros (HMM)** | HMM | Algoritmo de Baum-Welch (EM) | $\lambda^* = \arg\max_\lambda P(O \mid \lambda)$ |

### Redes Bayesianas: Eliminación de Variables en 6 Pasos

| Paso | Denominación | Operación realizada |
| :---: | :--- | :--- |
| **Paso 1** | **Formulación simbólica** | Define $P(\mathbf{Q} \mid \mathbf{e}) = \alpha \sum_{\mathbf{H}} P(\mathbf{Q}, \mathbf{H}, \mathbf{e})$ y clasifica el tipo de inferencia (Predictiva, Diagnóstica, Intercausal o Mixta). |
| **Paso 2** | **Poda de variables** | Reduce al subgrafo ancestral de $\mathbf{Q} \cup \mathbf{E}$ y verifica atajo por Manta de Markov $MB(X)$. |
| **Paso 3** | **Factores iniciales** | Convierte CPTs activas en factores $f_{X_i}$ y los restringe con la evidencia $\mathbf{e}$. |
| **Paso 4** | **Orden de eliminación $\pi$** | Ordena variables ocultas según la heurística elegida (`Min-Fill`, `Min-Degree`, `Práctico` o `Manual`). |
| **Paso 5** | **Ciclo suma-producto** | Multiplica los factores que contienen a cada $Z_k \in \pi$ y marginaliza $g_k = \sum_{Z_k} \prod f$. |
| **Paso 6** | **Normalización y verificación** | Calcula $P(\mathbf{e})$, $\alpha = 1/P(\mathbf{e})$, posterior $P(\mathbf{Q} \mid \mathbf{e})$ y contrasta contra Enumeración Completa. |

### Modelos Ocultos de Markov (Notación de Rabiner, $t = 1, \dots, T$)

| Problema | Algoritmo | Variables trazadas y verificación |
| :--- | :--- | :--- |
| **Evaluación** | **Forward (+ Backward)** | Tablas trellis $\alpha_t(i)$, factores de escala $c_t$, desglose por instante $t$, verificación cruzada Backward $\beta_t(i)$ y enumeración exhaustiva ($N^T \le 4096$). |
| **Decodificación** | **Viterbi** | Tabla trellis $\delta_t(j)$ (o $\ln \delta_t(j)$), punteros $\psi_t(j)$, candidatos por paso, tabla de *backtracking* $q_T^* \to \dots \to q_1^*$ y comprobación exacta de $P(Q^*, O \mid \lambda)$. |
| **Aprendizaje** | **Baum-Welch (EM)** | Historial de verosimilitud $\ln P(O \mid \lambda^{(k)})$ y $\Delta \ln P$, inspección por iteración de $\gamma_t(i)$ y $\xi_t(i, j)$, comparativa $\lambda^{(0)}$ vs. $\lambda^*$ y criterio de parada ($|\Delta \ln P| < \text{tolerancia}$ o máx. iteraciones). |

---

## 7. Catálogo de Modelos Oficiales de Prueba (`ejemplos/`)

### Redes Bayesianas (Fase 1 — 6 modelos)

| Archivo | Título del Modelo | Dominio | Nodos | Tipos de Variables | Descripción del Escenario |
| :--- | :--- | :--- | :---: | :--- | :--- |
| [`01-ciberseguridad-3-nodos.json`](ejemplos/01-ciberseguridad-3-nodos.json) | **Cadena de Phishing** | Ciberseguridad | 3 | Binarias (`P, C, A`) | Cadena causal ($P \to C \to A$) de correo malicioso, robo de credenciales y acceso no autorizado. |
| [`02-mundial-futbol-4-nodos.json`](ejemplos/02-mundial-futbol-4-nodos.json) | **Mundial de Fútbol (Clase)** | Deportes | 4 | Binarias (`L, R, F, G`) | Modelo base del curso con estructura en colisión ($L \to F \to G \leftarrow R$). |
| [`03-videojuegos-5-nodos.json`](ejemplos/03-videojuegos-5-nodos.json) | **Venta de Videojuegos** | Videojuegos | 5 | Binarias (`D, R, T, V, K`) | Lanzamiento digital donde descuento, reseñas y viralidad determinan ventas y Top 10. |
| [`04-ransomware-6-nodos.json`](ejemplos/04-ransomware-6-nodos.json) | **Infección por Ransomware** | Ciberseguridad | 6 | Binarias (`P, V, I, C, T, L`) | Dos vectores de infección, dos señales de detección y pérdida de datos. |
| [`05-mundial-octavos-10-nodos.json`](ejemplos/05-mundial-octavos-10-nodos.json) | **Octavos de Final del Mundial** | Deportes | 10 | Binarias (`Le, Rk, Pf, Cl, Of, Df, G, Go, Ta, Cm`) | Red densa de 10 nodos con causas físicas/climáticas y desenlaces del partido. |
| [`bonus-consolas-multivaluada-7-nodos.json`](ejemplos/bonus-consolas-multivaluada-7-nodos.json) | **Consolas Multivaluada** | Videojuegos | 7 | Discreta 3 estados (`Pl`) + 6 binarias | Demuestra inferencia exacta mezclando variables multivaluadas y binarias. |

### Modelos Ocultos de Markov (Fase 2 — 6 modelos en galería)

| Archivo | Título del Modelo | $N$ | $M$ | Verificación incluida |
| :--- | :--- | :---: | :---: | :--- |
| [`hmm-01-clima-actividad-2-estados.json`](ejemplos/hmm-01-clima-actividad-2-estados.json) | **Clima y Actividades Diarias** | 2 | 3 | `[Pasear, Comprar, Limpiar]` $\to P(O\mid\lambda)=0.03564$, $Q^*=S\to L\to L$ |
| [`hmm-02-ciberseguridad-ids-3-estados.json`](ejemplos/hmm-02-ciberseguridad-ids-3-estados.json) | **Monitoreo IDS de Red Corporativa** | 3 | 3 | `[Normal, Anomalo, Critico]` $\to P(O\mid\lambda)=0.037466$, $Q^*=N\to S\to C$ |
| [`hmm-03-mundial-ritmo-partido-4-estados.json`](ejemplos/hmm-03-mundial-ritmo-partido-4-estados.json) | **Ritmo Táctico en Partido del Mundial** | 4 | 4 | `[Posesion, Tiro, Despeje, Recuperacion]` $\to P(O\mid\lambda)=0.003441$, $Q^*=D\to D\to R\to R$ |
| [`hmm-04-moneda-justa-cargada-2-estados.json`](ejemplos/hmm-04-moneda-justa-cargada-2-estados.json) | **Moneda Justa y Cargada** | 2 | 2 | `[Cara, Cara, Cruz]` $\to P(O\mid\lambda)=0.142835$, $Q^*=C\to C\to J$ |
| [`hmm-05-estudio-examen-2-estados.json`](ejemplos/hmm-05-estudio-examen-2-estados.json) | **Estudio y Calificaciones** | 2 | 3 | `[Alta, Media, Baja]` $\to 0.02814$; Viterbi `[Alta, Baja, Baja]` $\to Q^*=P\to D\to D$ |
| [`hmm-06-trafico-semaforo-3-estados.json`](ejemplos/hmm-06-trafico-semaforo-3-estados.json) | **Tráfico Urbano** | 3 | 3 | `[Rapido, Normal, Lento]` $\to P(O\mid\lambda)=0.0428$, $Q^*=F\to M\to C$ |

> En `ejemplos/` también se incluyen 4 modelos HMM adicionales de prueba de escala (`hmm-04-redes-trafico-5-estados.json`, `hmm-05-videojuegos-comportamiento-6-estados.json`, `hmm-06-diagnostico-sistema-8-estados.json` y `hmm-07-operacion-compleja-10-estados.json`) disponibles para importación manual desde el botón **Importar**.

---

## 8. Especificación del Formato JSON de Persistencia

La importación utiliza un parser unificado validado con Zod v4 ([`serializador.ts`](src/nucleo/persistencia/serializador.ts)): si el JSON declara `"tipoModelo": "hmm"` abre el módulo HMM (`src/nucleo/persistencia/esquemaHmm.ts`); en caso contrario (o con `"tipoModelo": "red-bayesiana"`) valida e importa como Red Bayesiana de Fase 1 (`src/nucleo/persistencia/esquema.ts`).

### Formato Red Bayesiana (`versionEsquema: "1.0"`)

```json
{
  "versionEsquema": "1.0",
  "metadatos": {
    "id": "identificador-unico-red",
    "titulo": "Título del modelo probabilístico",
    "descripcion": "Descripción del dominio",
    "autor": "Nombre del autor o equipo",
    "dominio": "Ciberseguridad | Deportes | etc."
  },
  "nodos": [
    {
      "id": "F",
      "nombre": "Forma del Equipo",
      "estados": ["1", "0"],
      "etiquetasEstados": { "1": "Buena", "0": "Mala" },
      "padres": ["L"],
      "posicion": { "x": 100, "y": 200 },
      "cpt": [
        { "cuando": { "L": "1" }, "probabilidades": { "1": 0.4, "0": 0.6 } },
        { "cuando": { "L": "0" }, "probabilidades": { "1": 0.8, "0": 0.2 } }
      ]
    }
  ],
  "consultasPredefinidas": [
    {
      "id": "consulta-ejemplo",
      "etiqueta": "P(G = 1 | L = 1)",
      "variablesConsulta": ["G"],
      "evidencia": { "L": "1" },
      "ordenSugerido": ["R", "F"]
    }
  ]
}
```

### Formato Modelo Oculto de Markov (`tipoModelo: "hmm"`, `versionEsquema: "1.0"`)

```json
{
  "tipoModelo": "hmm",
  "versionEsquema": "1.0",
  "metadatos": {
    "id": "hmm-moneda-justa-cargada-2-estados",
    "titulo": "HMM 4: Moneda Justa y Cargada (2 estados)",
    "dominio": "Probabilidad Básica"
  },
  "estados": [
    { "id": "J", "nombre": "Justa", "posicion": { "x": 140, "y": 180 } },
    { "id": "C", "nombre": "Cargada", "posicion": { "x": 420, "y": 180 } }
  ],
  "simbolos": [
    { "id": "Cara", "nombre": "Cara" },
    { "id": "Cruz", "nombre": "Cruz" }
  ],
  "pi": [0.5, 0.5],
  "A": [[0.7, 0.3], [0.3, 0.7]],
  "B": [[0.5, 0.5], [0.8, 0.2]],
  "secuenciasPredefinidas": [
    {
      "id": "hmm4-decodificacion",
      "etiqueta": "Viterbi — [Cara, Cara, Cruz]",
      "problemaSugerido": "decodificacion-hmm",
      "observaciones": ["Cara", "Cara", "Cruz"]
    }
  ]
}
```

---

## 9. Créditos y Equipo de Desarrollo

Proyecto integrador para la materia de Modelos Probabilistas, Ingeniería en Computación, Facultad de Ingeniería Eléctrica (FIE) · UMSNH.

| Integrante | Rol | Trabajo realizado |
| :--- | :--- | :--- |
| **Moisés Moreno Cortez** | Lógica matemática y base del proyecto | Estructura general (Fase 1 y Fase 2), Eliminación de Variables y enumeración, selector automático de algoritmo (`selectorAlgoritmo.ts`), algoritmos HMM (`forward.ts`, `backward.ts`, `viterbi.ts`, `baumWelch.ts`), guardado y carga en JSON (`esquemaHmm.ts`, `serializador.ts`), modelos HMM de ejemplo (`Clima` de 2 estados, `Moneda` de 2 estados y pruebas de escala de 5 a 10 estados), pruebas en Vitest y publicación en GitHub Pages. |
| **César Ambris Salguero** | Editores, reportes y memoria técnica | Barra superior y selector de problema (`BarraSuperior.tsx`, `SelectorProblemaModal.tsx`), editores de nodos/CPT y matrices HMM (`PanelEditor.tsx`, `PanelEditorHmm.tsx`, `TablaMatrizEstocastica.tsx`, `EditorSecuenciaHmm.tsx`), reportes imprimibles y en Markdown (`VistaReporte.tsx`, `VistaReporteHmm.tsx`, `formateadorReporteHmm.ts`), modelos de ejemplo (5 y 6 nodos en Fase 1; `Monitoreo IDS` de 3 estados y `Estudio y Calificaciones` de 2 estados en Fase 2) y memoria técnica. |
| **Leonardo Soria Raya** | Grafos, tablas y documentación | Paneles de inferencia y resultados (`PanelInferencia.tsx`, `PanelResolucionHmm.tsx`), grafos con nodos, ciclos y auto-bucles en React Flow (`NodoGrafo.tsx`, `LienzoHmm.tsx`, `NodoEstadoHmm.tsx`, `AristaTransicionHmm.tsx`), tablas de factores y paso a paso (`TablaFactor.tsx`, `ModalTrazaHmm.tsx`, `TablasTrazaHmm.tsx`), modelos de ejemplo (4, 7 y 10 nodos en Fase 1; `Ritmo Mundial` de 4 estados y `Tráfico Urbano` de 3 estados en Fase 2) y documentación. |

---

### Licencia y Uso Académico

Este proyecto ha sido desarrollado con fines exclusivamente académicos.
