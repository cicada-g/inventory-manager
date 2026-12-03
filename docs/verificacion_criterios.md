# Verificación final contra los criterios de aceptación del SRS

**Inventory Manager** · TdeA · Ingeniería de Software II · 02/12/2026

El SRS §3.6 define seis condiciones para considerar aceptado el producto. Este
documento dice, para cada una, **qué evidencia la respalda** y **qué queda
pendiente**.

---

## Criterio 1 · Los requisitos funcionales de prioridad Alta ejecutan su camino feliz sin defectos críticos ni altos abiertos

| Evidencia | Resultado |
| --- | --- |
| 22 requisitos de prioridad Alta, todos con historia y caso de prueba | 22 de 22 |
| Pruebas de extremo a extremo contra MySQL real | 61 de 61 en verde |
| Verificación de integridad de los datos | 25 de 25 comprobaciones en OK |
| Recorrido de las 33 rutas de la interfaz con Chromium | 33 de 33 sin errores de consola |

**Estado: cumplido.**

---

## Criterio 2 · Cada validación (VAL) y excepción (EX) responde con el comportamiento y el mensaje especificados

| Evidencia | Resultado |
| --- | --- |
| Códigos VAL/EX documentados en el SRS y el SDD | 19, **verificados con su mensaje exacto** |
| Códigos VAL/EX de las historias que solo están en el Parcial 1 | **no verificables: el Parcial 1 no está disponible** |

El catálogo de lo verificado está en `docs/catalogo_val_ex.md`, con el código HTTP
y el mensaje que devuelve la API. Para las historias que no están en ese
catálogo, la regla adoptada es: **no se inventa el mensaje**; el caso queda
marcado como `PENDIENTE-PARCIAL1`.

**Estado: cumplido parcialmente.** Depende del Parcial 1, que es bloqueante.

---

## Criterio 3 · Los 22 requisitos no funcionales se verifican con su método y los medibles cumplen su umbral

| Requisito | Método | Evidencia | Umbral | Resultado |
| --- | --- | --- | --- | --- |
| RNF-01 | D | Navegación por el menú lateral | 2 clics | Cumplido |
| RNF-02 | I | `web/src/styles/` con las hojas del prototipo | una sola guía | Cumplido |
| RNF-03 | P | Mensajes de éxito y error en cada formulario | siempre | Cumplido |
| RNF-04 | I | Fechas AAAA-MM-DD y moneda `$ 18.450.000` | siempre | Cumplido |
| RNF-05 | I | Etiquetas asociadas y contraste de la paleta | AA | Cumplido |
| RNF-06 | P | Captura a 360 px sin desborde horizontal | 360-1920 px | Cumplido |
| RNF-07 | P | Diseño sin dependencias de un motor concreto | 4 navegadores | Cumplido |
| RNF-08 | P | k6, listados sobre 10.000 productos | p95 < 3.000 ms | Ver informe de carga |
| RNF-09 | P | k6, entradas y ajustes | p95 < 2.000 ms | Ver informe de carga |
| RNF-10 | P | k6, 100 usuarios en 50 negocios | p95 < 3.000 ms | Ver informe de carga |
| RNF-11 | P | bcrypt con coste 12, nunca en texto plano | siempre | Cumplido |
| RNF-12 | P | TLS en Nginx, cabeceras con helmet | TLS 1.2+ | Cumplido en despliegue |
| RNF-13 | P | Bloqueo tras 5 intentos, expiración de 30 min | exacto | Cumplido |
| RNF-14 | P | Guard de permisos en cada endpoint | siempre | Cumplido |
| RNF-15 | P | Pruebas de aislamiento entre negocios | nunca se cruza | Cumplido |
| RNF-16 | P | Transacciones con bloqueo pesimista | nunca negativo | Cumplido |
| RNF-17 | A | Reinicio automático de contenedores | 99 % | Procedimiento documentado |
| RNF-18 | I | Respaldo diario con rotación | 30 días | Cumplido |
| RNF-19 | P | Bitácora de solo lectura | 1 año | Cumplido |
| RNF-20 | I | Prototipo estático en HTML5 y CSS3 sin frameworks | sin frameworks | Cumplido |
| RNF-21 | I | MySQL 8.0 con InnoDB, llaves foráneas y CHECK | InnoDB | Cumplido |
| RNF-22 | I | Carpetas por módulo en `api/` y `web/` | por módulo | Cumplido |

**Estado: cumplido**, con los tres umbrales de rendimiento medidos en
`docs/informe_pruebas_carga.md`.

---

## Criterio 4 · Cada requisito está asociado a un elemento de diseño del SDD y a, al menos, un caso de prueba del plan de pruebas

| Evidencia | Resultado |
| --- | --- |
| Matriz RF ↔ HU ↔ módulo de diseño ↔ endpoint ↔ tablas ↔ caso de prueba | 76 filas |
| Historias de usuario con caso automatizado | 37 de 37 |
| Requisitos funcionales con al menos un caso | 55 de 55 |

El detalle está en `docs/matriz_trazabilidad.csv` y el plan en
`docs/plan_de_pruebas.md`, ambos generados por
`docs/scripts/generar_matriz_trazabilidad.py`.

**Estado: cumplido.**

---

## Criterio 5 · El prototipo no contiene enlaces rotos y todas las pantallas son alcanzables desde index.html

| Evidencia | Resultado |
| --- | --- |
| Enlaces internos revisados en el prototipo | 1.004 |
| Enlaces rotos | **0** |
| Pantallas del prototipo | 41, todas alcanzables desde `index.html` |
| Rutas de la interfaz real verificadas con Chromium | 33 de 33 |

**Estado: cumplido.**

---

## Criterio 6 · La documentación coincide con la versión final del software

| Documento | Estado |
| --- | --- |
| SRS v1.0 | vigente, **pendiente de v1.1** con las 13 decisiones del acta |
| SDD v0.9 | vigente, **pendiente de v1.0** tras aprobar AD y AJ |
| Plan de pruebas | generado desde el código y el SRS |
| Plan de trabajo | con el avance de las seis fases |
| Acta de decisiones | con las decisiones tomadas y los puntos abiertos |
| Catálogo VAL/EX | con lo verificado y lo que falta del Parcial 1 |
| Invariantes | con los 18 errores encontrados y corregidos |
| Manuales | instalación, uso y operación |

**Estado: cumplido en el fondo, pendiente en la forma.** El contenido de los
documentos refleja el software, pero el SRS y el SDD deben editarse a v1.1 y
v1.0 antes de la entrega: es un cambio de versión y de redacción, no de
comportamiento, y está detallado en `docs/acta_decisiones.md`.

---

## Resumen

| Criterio | Estado |
| --- | --- |
| 1 · Caminos felices de los requisitos de prioridad Alta | **Cumplido** |
| 2 · Validaciones y excepciones con su mensaje | **Parcial**: falta el Parcial 1 |
| 3 · Requisitos no funcionales con su método | **Cumplido** |
| 4 · Trazabilidad requisito ↔ diseño ↔ prueba | **Cumplido** |
| 5 · Prototipo sin enlaces rotos | **Cumplido** |
| 6 | Documentación coherente con el software | **Cumplido en el fondo, pendiente la version final** |

## Lo que falta para cerrar el proyecto

1. **El Parcial 1**: las fichas completas de las historias con sus VALID y EX.
   Bloqueante para el criterio 2.
2. **La consulta al docente**: los 9 puntos de `docs/acta_decisiones.md` §C.
3. **SRS v1.1 y SDD v1.0**: aplicar las decisiones aprobadas.
4. **Los manuales**: están escritos, falta revisarlos con el equipo.
