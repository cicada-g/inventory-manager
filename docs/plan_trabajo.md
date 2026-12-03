# Plan de trabajo — Inventory Manager

**Proyecto:** Inventory Manager · sistema de gestión de inventarios multiempresa
**Equipo:** Miguel Triviño · Diego Sanabria · Dumas Restrepo — TdeA, Ingeniería de Software II
**Docente:** Yan Carlo Angarita Sanguino
**Fecha del análisis:** 21 de noviembre de 2026
**Naturaleza de este documento:** planificación. **No contiene código**; define qué se va a construir, en qué orden, cómo se reparte el trabajo y qué decisiones hay que tomar antes de la primera línea de código.

---

## 0. Bitácora de avance

| Fecha | Hito | Estado |
| --- | --- | --- |
| 21/11/2026 | Lectura del SRS v1.0 y el SDD v0.9, verificación del prototipo en el repositorio | **Hecho** |
| 21/11/2026 | 13 puntos por cerrar detectados (8 de los documentos + 5 hallazgos propios) | **Documentado**, pendientes de firma |
| 21/11/2026 | Decisiones del equipo: Escenario A, módulo por módulo, repositorio nuevo | **Firmado** (acta §0) |
| 21/11/2026 | **Fase 1 — Base de datos**: esquema de 21 tablas reconstruido, validado en MySQL/MariaDB, idempotente, 15/15 verificaciones de integridad en OK | **Hecho** |
| 21/11/2026 | Semilla de datos: 3 negocios, 16 usuarios, 500 productos, 2.212 movimientos de 6 meses, 709 existencias, 120 alertas | **Hecho** |
| 21/11/2026 | Catálogo consolidado de VAL/EX (19 códigos documentados) y plantilla para las HU | **Hecho** |
| 21/11/2026 | **Revisión de cimientos**: 9 invariantes de aislamiento que el DDL no expresa, documentados y verificados | **Hecho** |
| 21/11/2026 | **Fase 2 — Cimientos de la API**: autenticación, sesiones, guards, permisos, bitácora y aislamiento | **Hecho** — 19/19 pruebas contra MySQL real |
| 01/12/2026 | **Fase 3 — Catálogo, existencias y movimientos**: productos, categorías, proveedores, almacenes, existencias, entradas, salidas, ajustes y anulación | **Hecho** — 41/41 pruebas, incluida la de concurrencia |
| 01/12/2026 | **Fase 4 — Dashboard, reportes, exportación, notificaciones, usuarios y roles** | **Hecho** — 61/61 pruebas |
| 01/12/2026 | **Fase 5 — Interfaz React**: 33 rutas, 12 componentes reutilizables y el CSS del prototipo reutilizado tal cual | **Hecho** — 33/33 rutas verificadas con Chromium |
| 02/12/2026 | **Fase 6 — Cierre**: carga con k6, plan de pruebas y trazabilidad final, despliegue y tres manuales | **Hecho** |
| — | Pendiente del docente: los 9 puntos de la consulta y el Parcial 1 | **Bloqueante** |

**Lo que sigue, en orden:** Fase 2 (auth, sesiones, guards, aislamiento, bitácora) → primer módulo vertical completo (registrar una salida) → catálogo → interfaz → reportes → pruebas → despliegue.

---

## 1. Lectura del proyecto en un minuto

Inventory Manager es una aplicación web multiempresa que resuelve el control de existencias de pequeños y medianos negocios colombianos. El SRS define **55 requisitos funcionales (RF)**, **22 no funcionales (RNF)**, **37 historias de usuario (HU)**, **14 reglas de negocio (RN)**, **12 requisitos de datos (RD)** y 41 pantallas. El SDD define la arquitectura: monolito modular en capas con React + TypeScript (cliente), NestJS + TypeORM (API), MySQL 8.0 (datos), sesiones en servidor, RBAC verificado en cada endpoint, Docker Compose + Nginx con TLS.

El prototipo de 41 pantallas y el modelo de datos ya están listos. **Lo que falta es el software**: API, lógica de negocio, interfaz real, pruebas, despliegue y manuales.

### Estado verificado del prototipo (inspección del repositorio público)

| Comprobación | Resultado |
| --- | --- |
| Pantallas `.html` en `pages/` | **41** — coinciden con el SRS §6.1 |
| Carpetas de módulo | 13 (auth, dashboard, products, categories, suppliers, warehouses, inventory, movements, users, roles, reports, settings, profile) |
| Enlaces internos revisados | **1.004** |
| **Enlaces rotos** | **0** ✅ — se cumple el criterio de aceptación N.º 5 del SRS |
| Hojas de estilo | 3 archivos, **9,3 KB en total**, ~60 clases |
| Pantallas con `<table>` / `<form>` / modal | 21 / 39 / 39 |
| Consistencia de layout | 38 pantallas con sidebar + topbar idénticos; `index.html` sin sidebar por diseño |
| JavaScript | **0** — prototipo 100 % estático (modales en markup puro) |
| Formato de fechas | `type="date"` nativo → **confirma el punto 5 de los puntos abiertos del SRS** (muestra el formato del navegador, no AAAA-MM-DD) |
| Repositorio | Público, 2 ramas (`main`, `feature/desing-project`), 1 commit |

### Qué falta en el repositorio

El SDD referencia tres artefactos que **no están en el repositorio público**: `inventory_manager_schema.sql` (19 tablas), `diagrama_er.svg` y `openapi.yaml`. El Parcial 1 contiene el diccionario de datos y las HU completas con sus validaciones y excepciones. **Sin esos tres insumos no se puede empezar la Fase 1**, porque las VAL/EX de cada HU son la especificación concreta que se convierte en código y en casos de prueba.

> **Estado al 21/11/2026:** el repositorio público se revisó a fondo (2 ramas, **1 solo commit**, sin `api/`, sin `docs/` y sin ningún `.sql`). El esquema se **reconstruyó** desde el SRS §3.4, el SDD §5.1–5.4 y los ajustes AJ-01…AJ-06: 21 tablas, ejecutado dos veces seguidas sin errores y con las 15 verificaciones de integridad en OK. El **Parcial 1 sigue faltando** y es bloqueante para las VAL/EX de las historias que no aparecen en el SRS ni en el SDD (ver `docs/catalogo_val_ex.md`).

---

## 2. Lo más importante que hay que decidir (antes de codificar)

El mayor riesgo de este proyecto **no es técnico, es de alcance**. De "prototipo + documentos" a "software completo" hay un salto grande: 55 RF, 41 pantallas, 21 tablas, una API completa, 5 roles con RBAC, multi-tenant, informes con exportación PDF/Excel, despliegue TLS, pruebas automatizadas y documentación. Con 3 personas y un calendario académico.

Por eso el plan empieza por cerrar decisiones, no por escribir código.

### 2.1 Los 8 puntos abiertos del SRS (§6.3) + el 8.º que añade el SDD

Todos tienen propuesta en el SDD §5.6. Mi recomendación, con el argumento para que decidan rápido:

| # | Punto abierto | Recomendación | Por qué |
| --- | --- | --- | --- |
| 1 | RNF-13 exige bloquear la cuenta tras 5 intentos, pero no hay columnas | **Aprobar AJ-01** (`intentos_fallidos`, `bloqueado_hasta`) | Es el único ajuste que desbloquea un RNF medible. Costo: 2 columnas. |
| 2 | Existe el tipo TRASLADO y la alerta «traslado pendiente», pero ninguna historia crea traslados | **Fuera de alcance en 1.0** + **ajustar el prototipo**: la campana ya muestra «Traslado pendiente» y no existirá en la 1.0 | Coherente con el SDD, pero hay que quitar la alerta visible o el docente la leerá como inconsistencia entre docs y software |
| 3 | RF-55 registra bitácora pero no hay pantalla para consultarla | **Sí: endpoint `GET /bitacora` + pantalla de solo lectura (Admin y Auditor) + HU-38** | El interceptor global ya escribe la bitácora: el costo marginal es una pantalla y un listado. Además el stakeholder «Auditor» (RNF-19) no tiene forma de ver su propio requisito |
| 4 | RN-06 dice «movimiento contrario», el modelo dice estado ANULADO | **Aprobar la propuesta del SDD**: movimiento inverso + original en ANULADO + AJ-04 (`movimiento_anulado_id`) | Es la única forma de que la anulación sea auditable |
| 5 | RNF-04 exige AAAA-MM-DD, el prototipo usa el formato del navegador | **Componente de fecha propio en React** (no `<input type="date">` nativo) | Verificado: el prototipo usa `type="date"`. Es un cambio de 1 componente, no de 41 pantallas |
| 6 | RN-32.3 permite eliminar roles personalizados pero no hay historia ni pantalla | **Mantener la regla + `DELETE /roles/{id}` solo para personalizados sin usuarios + HU-39** | Es un endpoint pequeño (~20 líneas) y ya está especificado en el SDD. Nota: RN-05 no incluye los roles en la lista de «no se eliminan», así que no hay contradicción |
| 7 | `notificacion.leida` es única por negocio: si uno lee, desaparece para los demás | **Aprobar AJ-05** (`notificacion_lectura` por usuario) | Bug real de producto, no solo de documento |
| 8 | ¿Estado del producto por total o por almacén? | **Por total del producto** en listados, dashboard y alertas; **por almacén** solo en el detalle de existencias | Es lo que propone el SDD. Importa porque define RN-01, RF-17, RF-30, el cálculo del valor del inventario y cuándo se dispara una alerta |

### 2.2 Cinco hallazgos nuevos que los documentos no registran

Esto es lo que la revisión cruzada del prototipo y del esquema Adds — conviene resolverlo antes de que aparezca como defecto en la revisión:

| # | Hallazgo | Impacto | Recomendación |
| --- | --- | --- | --- |
| 9 | **RNF-20 contradice AD-02.** RNF-20 dice «el prototipo de interfaces se construirá con HTML5 y CSS3 estáticos, sin frameworks externos». Leído literal, la SPA en React de AD-02 incumple un RNF | Riesgo directo de evaluación: el docente puede leer «sin frameworks» como restricción de la entrega final | **Reescribir RNF-20** para que aplique explícitamente al prototipo del Taller N.º 9 (que es lo que ya se entregó) y añadir una nota: «la interfaz final reutiliza su guía de estilos». Si el docente lo interpreta literal, se justifica la excepción por escrito |
| 10 | **`sesion` no está en el diccionario de datos.** AJ-02 crea la tabla, pero no aparece en el SRS §3.4 (RD-01 dice 19 tablas) ni en el SDD §5.3 | El SRS dice «19 tablas» en tres lugares (§1.5, §2.6, RD-01) y con AJ-02 + AJ-05 serán **21** | Actualizar SRS a v1.1 y SDD a v1.0 con el conteo 21 y `sesion` en el diccionario. Documentos y software deben coincidir (criterio de aceptación N.º 6) |
| 11 | **RNF-10 está redactado en contra de sí mismo:** «API sin estado en memoria (la sesión vive en la base)». AD-06 define sesiones en servidor | Se lee como contradicción entre AD-06 y RNF-10 | Corregir a: «la API no mantiene estado en memoria; el estado de sesión vive en la base de datos, lo que permite varias instancias detrás de Nginx» |
| 12 | **El catálogo `permiso` no cierra con la matriz rol–módulo.** `permiso` es (módulo, acción), pero RF-45 exige permisos específicos de «entradas, salidas, ajustes, reportes, configuración» que no son un par (módulo, acción) | Sin resolverlo, RF-45 y la tabla `permiso` no son implementables de forma consistente | Definir el catálogo como (módulo, acción) **más** permisos especiales con módulo sintético (`MOVIMIENTOS` + acción `ENTRADA`/`SALIDA`/`AJUSTE`) y documentar el juego completo de permisos |
| 13 | **La numeración MOV-XXXX puede dejar hueco al anular.** Si la anulación genera un movimiento inverso (RN-06) y este consume consecutivo, aparece un hueco en la numeración visible, pese a que el SDD 4.6 promete «sin huecos» | Cosmético, pero es el tipo de detalle que el docente revisará en una demostración | Definir: el movimiento inverso **no** consume consecutivo (comparte el número con un sufijo) o se acepta y documenta el hueco |

### 2.3 Cinco decisiones que solo el docente puede responder

Estas no son técnicas y no las puedo deducir de los documentos. Son las que definen si el proyecto es aprobable:

1. **¿Qué alcance se entrega?** ¿La 1.0 completa del SRS (55 RF) o un subconjunto defendible? La rúbrica real no está en los documentos.
2. **¿Se exige que el prototipo estático siga existiendo como entregable aparte de la SPA final?** De la respuesta depende el punto 9 (RNF-20).
3. **¿Hay fecha de entrega de código además de la entrega documental?** El SRS está en v1.0 y el SDD en v0.9 «borrador para revisión del equipo». Si hay una fecha única, el corte de alcance se vuelve urgente.
4. **¿Qué infraestructura hay disponible?** Servidor con dominio y TLS, SMTP, correo institucional. Si no hay, el despliegue se demuestra con Docker Compose local y el manual de producción documentado.
5. **¿El repositorio sigue público o se crea uno nuevo para la implementación?** Hoy es público y solo tiene `main` y `feature/desing-project`.

---

## 3. Alcance de la entrega: tres escenarios

Recomiendo no decidir esto solo entre el equipo: es una conversación con el docente, esta semana, y que quede por escrito.

| | **Escenario A — Núcleo sólido** | **Escenario B — SRS completo** | **Escenario C — Documento primero** |
| --- | --- | --- | --- |
| **Alcance** | Auth multi-empresa, catálogo, existencias, movimientos, dashboard, bitácora. Reportes y exportación como bonus | Los 55 RF, los 37+ HU, las 41 pantallas | Software parcial funcional + documentación y trazabilidad completas |
| **Riesgo** | Bajo: entra en un semestre | **Alto**: no cabe en 3 personas | Bajo en código, alto en nota si el docente prioriza el producto |
| **Qué se sacrifica** | Exportación PDF/Excel, roles personalizados, configuración de permisos fina | Fechas, calidad de la interfaz, cobertura de pruebas | Laboratorio de integración, evidencia de ejecución |
| **Cuándo elegirlo** | Si hay fecha límite próxima o parciales intermedias | Si el docente exige el SRS completo y hay tiempo | Si el peso de la nota está en los documentos (IEEE 1016 / 29148) |

**Mi recomendación:** apuntar a **B con control de alcance estricto**, pero con **A como piso de entrega garantizada** definido en la Fase 0. Es decir: A siempre está completo y demostrable; B se completa si el tiempo lo permite. Así nunca se entrega "a medias" ni se pierde lo esencial.

---

## 4. Roadmap por fases

Estimaciones para 3 personas trabajando en paralelo (el calendario real se ajusta a las fechas del docente). Cada fase tiene un entregable **verificable** y un **criterio de salida**: si no se cumple, no se avanza.

### Fase 0 — Decisiones y alineación documental (1–2 días)

- **Objetivo:** cerrar los 13 puntos de la sección 2 y dejar los documentos coherentes con el software que se va a construir.
- **Entregable:** `acta_decisiones.md` firmado + **SRS v1.1** + **SDD v1.0** (aprobar AD-01…AD-13 y AJ-01…AJ-06, corregir los puntos 9–12, actualizar el conteo de tablas a 21, añadir las HU nuevas a §4.3 y §5).
- **Criterio de salida:** ningún punto abierto sin resolver; los tres documentos dicen lo mismo.
- **Es la fase que más.save tiempo del proyecto.** Cada punto abierto que llega sin resolver a la Fase 3 cuesta días.

### Fase 1 — Base de datos (2–3 días) — **COMPLETADA el 21/11/2026**

- **Objetivo:** esquema final y ejecutable.
- **Entregable:** `inventory_manager_schema.sql` con **21 tablas** (19 + `sesion` + `notificacion_lectura`) y los ajustes AJ-01…AJ-06 aplicados; `CHECK` de existencias ≥ 0, cantidad > 0, precio_venta ≥ precio_compra, stock_max ≥ stock_min; índices de SDD §5.2; claves foráneas `ON DELETE RESTRICT`; migraciones TypeORM versionadas; **datos de prueba** con 3 negocios (tienda, supermercado, veterinaria) × varios usuarios y ~500 productos con **6 meses de movimientos históricos** (imprescindible para que RF-09 y RF-50 tengan datos que mostrar); ER actualizado.
- **Criterio de salida:** el script corre limpio en MySQL 8.0 dos veces seguidas (idempotente) y el seed deja el dashboard con datos verosímiles.
- **Resultado real:** el esquema se ejecutó dos veces seguidas con **0 errores** y **21/21 tablas**; la semilla genera **3 negocios, 16 usuarios, 500 productos, 2.212 movimientos, 709 existencias y 120 alertas**; el script `db/scripts/verificar_datos.sql` da **15/15 verificaciones en OK** (no-negatividad, consecutivo sin huecos, coherencia existencia ↔ movimientos, unicidades, aislamiento por negocio, ajustes AJ y paridad con el prototipo). El stock de los 5 productos de la maqueta coincide exactamente con el prototipo del Taller N.º 9.

### Fase 2 — Cimientos de la API (3–4 días) — **COMPLETADA el 21/11/2026**

- **Objetivo:** que la seguridad y el aislamiento funcionen antes de construir módulos.
- **Entregable:** login, logout, recuperación de contraseña (token con hash, expira 30 min, un solo uso), cambio de negocio; tabla `sesion` + cookie HttpOnly/Secure/SameSite=Lax; expiración por inactividad (30 min) y «Recordar sesión» (7 días); bloqueo tras 5 intentos (AJ-01); **guard de sesión + negocio + permiso** (AD-08/T-01); repositorio base que **siempre** filtra por `negocio_id` (RNF-15); interceptor global de bitácora (AD-12); formato de errores `{codigo, mensaje, campos[]}` y filtro global (T-02); Swagger en `/api/docs`; health check.
- **Criterio de salida:** un usuario del negocio A **no puede ver ni tocar** datos del negocio B por API (ni siquiera adivinando un id) — con el caso de prueba escrito.
- **Resultado real:** la API arranca, se conecta a MySQL y responde. **19/19 pruebas de extremo a extremo en verde** contra MySQL real (no simuladores): login y cookie, elección de negocio, mensaje genérico ante credenciales erróneas, bloqueo tras 5 intentos, cuenta inactiva, sesión obligatoria, cambio de negocio, aislamiento entre negocios (404, no 403), permisos verificados en el servidor, cierre de sesión, perfil, bitácora de auditoría y recuperación de contraseña. El verificador de datos subió de 15 a **25 comprobaciones, todas en OK**.
- **Bugs encontrados y corregidos durante la fase:** 8 (ver `docs/invariantes.md`, sección 5). Los tres graves: el decorador de permisos generaba una clave mal formada y bloqueaba al administrador; `RateLimitService` no se podía inyectar en Nest; el guard global pedía repositorios fuera de su scope. Los tres habrían hecho que la API **no arrancara** o que fallara en producción.

### Fase 3 — Módulos núcleo (8–10 días) — **COMPLETADA el 01/12/2026**

Vertical slices, en este orden por valor:

| Orden | Slice | RF | Notas |
| --- | --- | --- | --- |
| 3.1 | Categorías, proveedores, almacenes | RF-18…RF-29 | Catálogos simples; incluyen RN-08 (no desactivar con productos activos / existencias > 0) |
| 3.2 | Productos | RF-12…RF-17 | SKU único por negocio, estado **calculado** (AD-09), validaciones de precio y stock |
| 3.3 | Existencias y ajustes | RF-30…RF-32 | Ajuste = movimiento con motivo y existencia previa (RD-07) |
| 3.4 | Movimientos: entrada, salida, anulación | RF-33…RF-38 | **Núcleo crítico**: `SELECT ... FOR UPDATE`, consecutivo por negocio con bloqueo de fila, nunca negativo, orden de bloqueos fijo (negocio → existencias por id) |
| 3.5 | Usuarios y roles | RF-39…RF-46 | Alta por negocio, RN-09 (último administrador), matriz de permisos, roles predeterminados protegidos |
| 3.6 | Configuración y perfil | RF-52…RF-54 | Datos del negocio, preferencias de alertas, perfil |

### Fase 4 — Lectura, análisis y soporte (4–5 días)

- **Objetivo:** dar valor visible al sistema.
- **Entregable:** dashboard (RF-08…RF-11) con la gráfica de 6 meses; reportes filtrados (RF-47…RF-50); **exportación PDF y Excel en el servidor** (AD-11, T-04: pdfkit + exceljs, con el nombre del negocio, fecha y usuario); notificaciones y lectura por usuario (AJ-05); resumen semanal por correo (@nestjs/schedule + Nodemailer); bitácora consultable (HU-38).
- **Criterio de salida:** el PDF y el Excel exportados corresponden **exactamente** a lo que el usuario filtró en pantalla.

### Fase 5 — Interfaz React (8–10 días, solapada con la Fase 3)

- **Objetivo:** convertir las 41 pantallas en rutas de React reutilizando la guía de estilos.
- **Ventaja verificada:** el CSS pesa 9,3 KB y usa ~60 clases con nombres semánticos (`card`, `kpi`, `form-grid`, `badge`, `modal`, `pagination`). **Las mismas clases funcionan en React** → la identidad visual del prototipo se conserva casi sin retrabajo.
- **Entregable:** `AppShell` (sidebar 240 px + topbar + migas), router con las rutas de SDD §4.2, capa de API con cliente tipado, componentes reutilizables (`DataTable` con búsqueda/filtros/orden/paginación, `Modal`, `StatusBadge`, `DatePicker` AAAA-MM-DD, `Toast` de éxito/error, `FormField` con etiqueta asociada), los 4 estados obligatorios por pantalla (cargando / con datos / vacía / error con los mensajes EX de las HU).
- **Criterio de salida:** 41 rutas renderizan con datos del seed; navegabilidad ≤ 2 clics (RNF-01); 360 px–1920 px (RNF-06).

### Fase 6 — Pruebas y trazabilidad (4–6 días)

- **Objetivo:** poder demostrar, no afirmar.
- **Entregable:** pruebas unitarias y de integración con **Jest + Supertest** (un caso por HU, con sus VAL y EX, usando los IDs `HU-nn.VAL-n` / `EX-n` del Parcial 1 como identificadores de caso); E2E con **Playwright** sobre los 5 flujos críticos (login → seleccionar negocio → entrada → salida → ajuste); pruebas de **aislamiento multiempresa** (RNF-15) y de **permisos** (RNF-14: cada rol con acceso permitido y denegado); **k6** para RNF-08 (listados < 3 s con 10.000 productos), RNF-09 (operaciones < 2 s) y RNF-10 (50 negocios / 100 usuarios concurrentes); **matriz de trazabilidad SRS ↔ SDD ↔ pruebas** que satisfaga el criterio de aceptación N.º 4; integración continua en GitHub Actions (lint + test + build).
- **Criterio de salida:** la matriz queda en verde y cada RNF medible tiene su prueba o su método de verificación (P/D/I/A) ejecutado.

### Fase 7 — Despliegue, operación y documentación (3–4 días)

- **Entregable:** `docker-compose.yml` (web + api + mysql) con Nginx y TLS; **backup diario con `mysqldump` y rotación de 30 días** (RNF-18); script de restauración probado (un backup que nunca se restauró no es un backup); **manual de instalación**, **manual de usuario** y **manual de operación**; README; `.env.example` con todas las variables (`DB_*`, `SESSION_*`, `SMTP_*`, `COOKIE_SECURE`) sin secretos versionados; para la demo, si no hay servidor con dominio, Nginx con certificado autofirmado o Caddy con TLS local.

### Fase 8 — Cierre académico (1–2 días)

Revisión final contra los **6 criterios de aceptación del SRS §3.6** (uno por uno, con evidencia), versionado final de los tres documentos, y preparación de la demo: 5 flujos en menos de 5 minutos.

---

## 5. Cómo se reparte el trabajo entre los tres

**Error clásico a evitar:** repartir por capa (una persona solo el backend, otra solo el frontend). Con 3 personas eso crea esperas y la interfaz queda al final, cuando ya no hay tiempo de corregirla.

**Modelo recomendado: vertical slices + un dueño de los cimientos.**

| Persona | Foco principal |-responsabilidad transversal |
| --- | --- | --- |
| **A — Seguridad y dominio** | Fase 2 completa (sesiones, guards, RBAC, bitácora) + usuarios, roles, configuración | Ser el **dueño de los cimientos**: los publica y los documenta para los demás |
| **B — Catálogo** | Categorías, proveedores, almacenes, productos, existencias y ajustes + su interfaz | Dueño de la **integridad del catálogo** (RN-05, RN-08, unicidades) |
| **C — Movimiento y análisis** | Entradas, salidas, anulación, dashboard, reportes, exportación, notificaciones | Dueño de los **datos verosímiles** (seed + k6) y de la **demo** |

Reglas que hacen funcionar esto:

1. **Nadie aprueba su propio PR.** Revisión cruzada obligatoria.
2. **La persona dueña de los cimientos hace pair programming con las otras dos en la Fase 2** — es la parte que, si se falla, rompe todo lo demás.
3. **Un solo dueño del esquema SQL** (propuesta: A), para que no haya migraciones conflictivas.
4. **Rama `develop` + una rama por feature** (`feature/movimientos-salida`). Hoy el repo tiene `main` y `feature/desing-project`, sin `develop`: hay que crearla.
5. **Definition of Done por PR:** código revisado + pruebas de su HU en verde + trazabilidad actualizada + documentación del endpoint si es nuevo + sin `console.log` ni secretos.

---

## 6. Cómo trabajamos juntos (ritmo de trabajo con la IA)

### Fuentes de verdad (jerarquía)

1. **SRS v1.1** → *qué* hay que hacer (RF, RNF, RN, HU, VAL/EX).
2. **SDD v1.0** → *cómo* se hace (AD, AJ, endpoints, modelo).
3. **Parcial 1** → las HU completas con validaciones, excepciones y el diccionario de datos (fuente de las VAL/EX y de los tipos de columna).
4. **`acta_decisiones.md`** → cualquier cambio sobre lo anterior, con fecha y motivo.

Regla de oro: **si algo no está en el SRS/Parcial 1, no se inventa.** Se propone como pregunta abierta en el acta y se decide antes de implementarlo.

### Ciclo de trabajo

```
Petición concreta  →  Artefacto producido  →  Revisión de ustedes  →  Merge
   (módulo + HU)        (código + pruebas)      (checklist SRS §3.6)
```

Un bloque de trabajo típico:

1. Me dicen el módulo y las HU involucradas (con sus VAL/EX del Parcial 1).
2. Yo produzco el artefacto completo: código, DTOs con las validaciones, casos de prueba de las VAL/EX, el contrato OpenAPI y un resumen de supuestos.
3. Ellos revisan contra el SRS y el SDD, ejecutan, yapprove o piden ajuste.
4. Se registra en el acta cualquier decisión que surge.

### Qué puedo entregar yo, por fase

| Fase | Entregable que puedo producir |
| --- | --- |
| 0 | Borrador del SRS v1.1 y del SDD v1.0 con las correcciones; acta de decisiones; **matriz de trazabilidad RF ↔ HU ↔ endpoint ↔ caso de prueba** construida desde el SRS §5 y el SDD §7.1 |
| 1 | `inventory_manager_schema.sql` final con los 21 objetos y los AJ aplicados; migraciones TypeORM; generador de datos de prueba con 6 meses de movimientos |
| 2 | Estructura NestJS con los 13 módulos; guard de sesión/negocio/permiso; repositorio base con filtro obligatorio de `negocio_id`; interceptor de bitácora; filtro global de errores; Swagger |
| 3 | Módulo por módulo: DTOs con las VAL de cada HU, servicio con las RN, endpoints y sus EX con los códigos HTTP del SDD §4.5 |
| 4 | Consultas de dashboard y reportes; exportadores pdfkit/exceljs; servicio de notificaciones con AJ-05; resumen semanal programado |
| 5 | `AppShell` y componentes base; rutas de las 41 pantallas; `DataTable`, `Modal`, `DatePicker` AAAA-MM-DD, `Toast`; estados vacío/cargando/error |
| 6 | Suite Jest + Supertest con los IDs de caso del Parcial 1; E2E Playwright de los 5 flujos; scripts k6 para RNF-08/09/10; plantilla de la matriz de trazabilidad |
| 7 | `docker-compose.yml`, configuración de Nginx con TLS, script de backup con rotación y script de restauración probada, y los tres manuales |

### Límites que me pongo (para no meter ruido en su proyecto)

- No cambio AD ni AJ sin visto bueno previo.
- No agrego requisitos que no estén en el SRS: los propongo como pregunta abierta.
- No toco el alcance de entrega sin consultarte.
- No invento datos reales ni uso datos personales reales: todo el seed es ficticio (coherente con el enfoque de protección de datos del SRS §4.4 y la Ley 1581 de 2012).

### Lo que necesito de ustedes para empezar

| Insumo | Para qué | Prioridad |
| --- | --- | --- |
| **Parcial 1** (HU completas con VAL/EX y diccionario de datos) | Sin esto no se pueden escribir las validaciones ni los casos de prueba | **Bloqueante** |
| **`inventory_manager_schema.sql` actual** | Para aplicar AJ-01…AJ-06 sobre lo que ya tienen, no rehacerlo | **Bloqueante** |
| **Rúbrica y fechas de entrega** | Para dimensionar el alcance y los escenarios de la sección 3 | Alta |
| **Acceso de escritura al repositorio** (o repositorio nuevo) | Hoy el repo es público y solo tiene `main` y `feature/desing-project` | Alta |
| **`openapi.yaml`** si ya existe | Para no duplicar el contrato de API | Media |
| Decisiones del docente sobre los 3 puntos de §2.3 | Defines el alcance | Media |

---

## 7. Riesgos y mitigación

| Riesgo | Prob. | Impacto | Mitigación |
| --- | --- | --- | --- |
| **Alcance mayor que la capacidad del equipo** | Alta | Crítico | Escenario A como piso (§3); puntos cerrados antes de codificar; talking con el docente en la semana 1 |
| **Falta el Parcial 1 o el esquema SQL** | Media | Crítico | Pedirlos hoy; si no están disponibles, reconstruir el esquema desde el SDD §5.3 y las HU del SRS (con el riesgo de no coincidir con la versión del docente) |
| **Reconciliar 41 pantallas estáticas con React** | Media | Medio | CSS de 9,3 KB y clases reutilizables; convertir por módulo, empezando por los 5 flujos críticos, no pantalla por pantalla en orden alfabético |
| **Aislamiento multiempresa con fugas** | Media | **Crítico** (es el requisito diferencial) | Filtro obligatorio por `negocio_id` en la capa de repositorio (no en cada consulta) + suite de pruebas negativas: «usuario del negocio A contra datos del negocio B» |
| **Concurrencia sobre existencias** | Media | Alto | `SELECT ... FOR UPDATE` + orden de bloqueos fijo + transacción en todas las operaciones que tocan existencias |
| **Servidor/HTTPS/SMTP no disponibles** | Alta | Medio | Docker Compose local con Nginx; SMTP de pruebas (Mailtrap/Ethereal) en desarrollo; procedures documentados para producción |
| **Datos de prueba pobres → dashboard vacío** | Media | Medio | Seed con 3 negocios y 6 meses de movimientos; el dashboard es la primera demo |
| **Deriva documental** (docs ≠ software) | Alta | Medio | Criterio de aceptación N.º 6 como checklist de cierre de cada fase; el SDD se actualiza junto al código, no después |
| **Repositorio público con historia de un solo commit** | Baja | Bajo | No versionar `.env` ni datos reales; si el docente lo pide, pasar a privado o usar un repo nuevo `inventory-manager-app` |
| **Agotamiento por fin de semestre** | Media | Medio | Fases cortas con entregable verificable; la Fase 6 (pruebas) no se sacrifica, es la que sostiene la nota |

---

## 8. Semana 1 — plan de acción concreto

| Día | Acción | Responsable | Resultado |
| --- | --- | --- | --- |
| 1 | Pedir al equipo: Parcial 1, `inventory_manager_schema.sql`, rúbrica y fechas | Equipo | Insumos en mano |
| 1 | Reunión de 45 min: decidir los 8 puntos abiertos + los 5 hallazgos nuevos | Los 3 | `acta_decisiones.md` con respuesta a cada punto |
| 2 | Consultation con el docente: alcance de entrega, RNF-20, criterios de la rúbrica | 1 responsable | Alcance por escrito |
| 2 | Actualizar SRS a v1.1 y SDD a v1.0 con las decisiones | Con apoyo de la IA | Documentos coherentes con el código que se va a escribir |
| 3 | Esquema SQL final (21 tablas) + migraciones + seed | Dueño del esquema | `schema.sql` corre limpio; base con datos de 3 negocios |
| 3 | Crear estructura de carpetas `web/` y `api/` + rama `develop` + CI básica | Equipo | Repo listo para código |
| 4–5 | Fase 2: auth, sesiones, guards, repositorio con filtro por `negocio_id`, interceptor de bitácora | Persona A + pair programming | Login real y aislamiento probado |
| 5 | Primera vertical slice end-to-end: **registrar una salida** (RF-34, RF-35, RN-07, RNF-16) | Persona C + apoyo | La parte más difícil del sistema, funcionando de punta a punta |
| Fin de semana | Demo interna de 15 min: login → entrar a negocio → salida → ver stock y bitácora | Equipo | Señal temprano de que la arquitectura aguanta |

**Hito de control (fin de semana 1):** si el login, el cambio de negocio y el registro de una salida funcionan con aislamiento por negocio y no existen en negativo, la arquitectura está validada y el resto es volumen. Si no, se corrige antes de construir sobre ella.

---

## 9. Resumen ejecutivo

1. **La documentación está mejor que el promedio**: los 55 RF están trazados a historias, la trazabilidad está completa, el prototipo tiene 41 pantallas sin enlaces rotos y el CSS es pequeño y portable. Eso es una base sólida.
2. **El riesgo real es de alcance y de coherencia documental**, no de tecnología. La pila propuesta (React + NestJS + MySQL) es la correcta para 3 personas y para un sistema transaccional con reglas de integridad estrictas.
3. **Antes de la primera línea de código** hay que cerrar 13 puntos (8 de los documentos + 5 hallazgos nuevos) y actualizar los documentos a SRS v1.1 / SDD v1.0 con el conteo de 21 tablas.
4. **La estrategia de entrega recomendada**: un piso (Escenario A) garantizado + un techo (Escenario B) por Defines, acordado con el docente esta semana.
5. **El ritmo con la IA**:usteds aportan la HU con sus VAL/EX y el criterio de aceptación; yo devuelvo artefactos completos y verificables módulo por módulo.
6. **La semana 1 termina con el sistema más difícil funcionando de punta a punta** (registrar una salida con bloqueo de fila, sin negativos y con bitácora). Si eso funciona, el resto es volumen.
