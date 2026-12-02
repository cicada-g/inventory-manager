# Acta de decisiones — Inventory Manager

**Fecha de apertura:** 21 de noviembre de 2026
**Estado:** propuesta de la IA, pendiente de confirmación del equipo y del docente
**Cómo usarla:** cada fila tiene una recomendación. El equipo marca **Aceptar** o **Cambiar** (y escribe el motivo). Las filas marcadas «Docente» requieren consulta antes de cerrarlas.
**Regla:** una decisión aceptada aquí manda sobre cualquier redacción anterior de los documentos; el cambio se refleja en el SRS v1.1 y el SDD v1.0.

---

## 0. Decisiones tomadas por el equipo el 21 de noviembre de 2026

Estas ya están firmes y no se vuelve a discutir en esta fase:

| # | Decisión | Valor | Consecuencia práctica |
| --- | --- | --- | --- |
| **D-01** | **Alcance de la entrega** | **Escenario A — Núcleo sólido** | Fuera del núcleo: exportación PDF/Excel, roles personalizados y configuración fina de permisos. Se priorizan autenticación multiempresa, catálogo, existencias, ajustes, movimientos, dashboard, bitácora, aislamiento por negocio y pruebas de los flujos críticos |
| **D-02** | **Ritmo de trabajo** | **Módulo por módulo con revisión** | La IA entrega un módulo completo (código + pruebas + contrato OpenAPI + resumen de supuestos); el equipo lo revisa contra el SRS y el SDD antes de fusionar |
| **D-03** | **Repositorio** | **Nuevo repositorio para la implementación** | El repositorio actual (`cicada-g/inventory-manager`) conserva el prototipo del Taller N.º 9 como entregable. El nuevo arranca con `main` + `develop` + ramas por módulo |
| **D-04** | **Insumos faltantes** | **No hay Parcial 1 ni `inventory_manager_schema.sql`** | El esquema se reconstruyó desde el SRS §3.4, el SDD §5.1–5.4 y los ajustes AJ-01…AJ-06 (21 tablas, 15/15 verificaciones de integridad en OK). El Parcial 1 sigue siendo **bloqueante** para las VAL/EX de las historias que no están en el SRS ni en el SDD: ver `docs/catalogo_val_ex.md` |

**Pendiente de consulta al docente:** los puntos 14 a 18 de esta acta (alcance evaluable, prototipo estático como entregable aparte, fecha de entrega del software, infraestructura disponible y visibilidad del repositorio).

---

## A. Puntos abiertos del SRS §6.3

| # | Decisión | Recomendación | Estado | Motivo |
| --- | --- | --- | --- | --- |
| 1 | Columnas de bloqueo de cuenta | **Aceptar AJ-01**: `usuario.intentos_fallidos` (int, default 0) y `usuario.bloqueado_hasta` (datetime, null) | ☐ Aceptar ☐ Cambiar | Sin esto el RNF-13 no es verificable |
| 2 | Traslados entre almacenes | **Fuera de alcance en 1.0** + **quitar la alerta «Traslado pendiente»** del prototipo y de la campana | ☐ Aceptar ☐ Cambiar | El tipo TRASLADO queda en el modelo para la v2; la alerta visible sería inconsistencia con el software |
| 3 | Pantalla de bitácora | **Sí**: `GET /bitacora` (solo lectura) + pantalla para Administrador y Auditor + **HU-38** | ☐ Aceptar ☐ Cambiar | El Auditor (RNF-19) no tiene forma de ver su propio requisito; costo marginal bajo |
| 4 | Anulación de movimientos | **Aceptar**: movimiento inverso + original en estado ANULADO + **AJ-04** (`movimiento.movimiento_anulado_id`) | ☐ Aceptar ☐ Cambiar | Único jeito auditable; coherente con RN-06 |
| 5 | Formato de fechas | **Componente de fecha propio** en React con formato AAAA-MM-DD (no `<input type="date">` nativo) | ☐ Aceptar ☐ Cambiar | Verificado: el prototipo usa `type="date"` y por eso no cumple RNF-04 |
| 6 | Eliminación de roles personalizados | **Mantener** `DELETE /roles/{id}` solo para roles personalizados **sin usuarios** + **HU-39** | ☐ Aceptar ☐ Cambiar | RN-05 no incluye los roles en la lista de «no se eliminan»; no hay contradicción |
| 7 | Lectura de notificaciones | **Aceptar AJ-05**: tabla `notificacion_lectura` (`notificacion_id`, `usuario_id`, `leida_en`) y retirar `notificacion.leida` | ☐ Aceptar ☐ Cambiar | Hoy, si un usuario lee la alerta, desaparece para los demás |
| 8 | Estado del producto: por total o por almacén | **Por total del producto** (suma de todos sus almacenes) en listados, dashboard y alertas; **por almacén** solo en el detalle de existencias | ☐ Aceptar ☐ Cambiar | Define RN-01, RF-17, RF-30, el valor del inventario y el disparo de alertas |

---

## B. Hallazgos propios de la revisión (no están en los documentos)

| # | Decisión | Recomendación | Estado | Motivo |
| --- | --- | --- | --- | --- |
| 9 | RNF-20 vs. React (AD-02) | **Reescribir RNF-20** para que aplique al prototipo del Taller N.º 9, y añadir en el SDD que la interfaz final reutiliza su guía de estilos | ☐ Aceptar ☐ Cambiar | Leído literal, «sin frameworks externos» prohíbe la SPA final: riesgo directo de evaluación |
| 10 | Conteo de tablas y tabla `sesion` | **Actualizar a 21 tablas** en SRS §1.5, §2.6, §3.4 (RD-01) y en SDD §1.2, §5.1, §5.3; **incluir `sesion`** en el diccionario de datos | ☐ Aceptar ☐ Cambiar | El SRS hoy afirma 19 tablas en tres lugares y nunca menciona `sesion` |
| 11 | Redacción de RNF-10 | **Corregir** a: «la API no mantiene estado en memoria; el estado de sesión vive en la base de datos, lo que permite varias instancias detrás de Nginx» | ☐ Aceptar ☐ Cambiar | La redacción actual contradice a AD-06 |
| 12 | Catálogo `permiso` y permisos específicos de RF-45 | **Definir** el catálogo con módulos sintéticos para los permisos especiales: `MOVIMIENTOS`+`ENTRADA`/`SALIDA`/`AJUSTE`, `REPORTES`+`EXPORTAR`, `CONFIGURACION`+`EDITAR` | ☐ Aceptar ☐ Cambiar | Sin esto RF-45 y la tabla `permiso` no son implementables de forma consistente |
| 13 | Numeración de movimientos al anular | **El movimiento inverso no consume consecutivo** (número del original con sufijo) | ☐ Aceptar ☐ Cambiar | Evita huecos visibles en la numeración MOV-XXXX, que el SDD promete no tener |

---

## C. Decisiones que requiere el docente

| # | Pregunta | Respuesta del docente | Estado |
| --- | --- | --- | --- |
| 14 | ¿Cuál es el alcance de entrega evaluable: los 55 RF completos (Escenario B) o un subconjunto (Escenario A)? | | ☐ Pendiente |
| 15 | ¿El prototipo estático se sigue entregando como artefacto independiente de la SPA final? | | ☐ Pendiente |
| 16 | ¿Hay fecha de entrega del software además de la entrega documental? | | ☐ Pendiente |
| 17 | ¿Qué.Infrastructure hay disponible (servidor con dominio y TLS, SMTP, correo de la institución)? | | ☐ Pendiente |
| 18 | ¿El repositorio sigue siendo público o se crea uno nuevo para la implementación? | | ☐ Pendiente |

### 14–15. Hallazgos de la Fase 3 (implementados, pendientes de ratificación)

| # | Decisión | Propuesta | Estado |
| --- | --- | --- | --- |
| **14** | **Permiso para anular movimientos.** La matriz rol–módulo del SRS §4.2 da a todos los roles solo «consultar» el historial de movimientos: con la SRS tal como está, **nadie puede anular un movimiento**, pero RN-06 exige que se pueda | Crear el permiso `MOVIMIENTOS:EDITAR` y asignarlo al **Administrador** y al **Encargado de inventario**. Los demás roles no anulan | ☐ Aceptar ☐ Cambiar |
| **15** | **Historia de usuario para la anulación.** El SRS define 37 HU y ninguna es la de anular movimientos | Proponer la **HU-38 «Anular movimiento»** con sus VAL y EX, siguiendo la plantilla de `docs/catalogo_val_ex.md` | ☐ Aceptar ☐ Cambiar |

### Decisiones tomadas en la Fase 4

| # | Decisión | Motivo |
| --- | --- | --- |
| **D-05** | **La exportación se genera en el servidor** (pdfkit + exceljs), no en el navegador | AD-11: así el permiso `REPORTES:EXPORTAR` se valida en el servidor y lo exportado es **exactamente** lo que el usuario filtra en pantalla |
| **D-06** | **La lectura de las alertas es por usuario** (`notificacion_lectura`) | AJ-05: antes, si alguien leía la alerta, desaparecía para los demás del negocio |
| **D-07** | **El nombre del archivo exportado lleva negocio, fecha y usuario** | RN-35.3 |
| **D-08** | **Se crea el permiso `MOVIMIENTOS:EDITAR`** y se asigna al Administrador y al Encargado | Sin él, RN-06 es imposible de cumplir (punto 14 de esta acta) |
| **D-09** | **El CSS del prototipo se reutiliza tal cual**; los ajustes propios van en `web/src/styles/aplicacion.css` | La interfaz real se ve como la maqueta y el prototipo del Taller N.º 9 sigue siendo un entregable intacto |
| **D-10** | **El `DatePicker` es un componente propio, no un `input type="date"`** | El nativo muestra el formato del navegador: es el punto 5 de los puntos abiertos del SRS y un incumplimiento de RNF-04 |
| **D-11** | **La semilla genera el historial con fechas relativas al día en que se carga** | El tablero calcula su ventana de 6 meses con el reloj del servidor: con fechas fijas, en unos meses se verian meses vacios |

---

## D. Decisiones de trabajo interno

| # | Decisión | Recomendación | Estado |
| --- | --- | --- | --- |
| 19 | Ramas | `main` (protegida) + `develop` + `feature/<módulo>-<HU>` + `hotfix/*` | ☐ Aceptar ☐ Cambiar |
| 20 | Estructura de carpetas | `web/` y `api/` en la raíz, con `docs/` para los tres documentos y el plan de pruebas | ☐ Aceptar ☐ Cambiar |
| 21 | Convenciones de commit y PR | Commits por tipo (feat/fix/docs/test/refactor) y PR con checklist de trazabilidad RF↔HU↔prueba | ☐ Aceptar ☐ Cambiar |
| 22 | Identificador de caso de prueba | Reutilizar los IDs del Parcial 1: `HU-nn.VAL-n` y `HU-nn.EX-n` | ☐ Aceptar ☐ Cambiar |
| 23 | Datos de prueba | 3 negocios (tienda, supermercado, veterinaria), ~500 productos, 6 meses de movimientos, usuarios de los 5 roles | ☐ Aceptar ☐ Cambiar |
| 24 | Entorno de demostración | Docker Compose local con Nginx; SMTP de pruebas en desarrollo; manual de producción | ☐ Aceptar ☐ Cambiar |

---

## Registro de cambios sobre lo aprobado

| Fecha | Decisión que cambió | Qué se actualiza | Quién |
| --- | --- | --- | --- |
| | | | |
