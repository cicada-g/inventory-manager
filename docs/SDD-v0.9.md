# Descripción de Diseño de Software (SDD)

**Inventory Manager: sistema de gestión de inventarios multiempresa**

Miguel Triviño, Diego Sanabria y Dumas Restrepo · Tecnológico de Antioquia Institución Universitaria (TdeA) · Ingeniería de Software II · Docente: Yan Carlo Angarita Sanguino · Versión 0.9 (borrador para revisión del equipo) · 17 de noviembre de 2026

## Control de versiones

| Versión | Fecha | Autor | Descripción del cambio | Aprobado por |
| --- | --- | --- | --- | --- |
| 0.9 | 17/11/2026 | Equipo | Propuesta de arquitectura, tecnologías y diseño detallado para revisión | Pendiente |
| 1.0 | Por definir | Equipo | Versión para entrega | Docente |

## 1. Introducción

### 1.1 Propósito

Este documento describe cómo se construirá Inventory Manager para cumplir la Especificación de Requisitos (SRS v1.0): arquitectura, módulos, datos, interfaces, seguridad y decisiones técnicas. Está dirigido al equipo de desarrollo, al docente y a quien deba probar o mantener el sistema. Sigue la estructura de IEEE 1016-2009 y representa la arquitectura con el modelo C4.

Las decisiones de esta versión son una propuesta para revisión. Cada una lleva un código (AD-xx) para poder modificarla sin reescribir el resto del documento.

### 1.2 Alcance

El diseño cubre los 55 requisitos funcionales y los 22 no funcionales del SRS, los 41 pantallas del prototipo y el modelo de 19 tablas. No diseña lo que el SRS deja fuera (facturación, órdenes de compra, integración con ERP, app móvil nativa, creación de traslados).

### 1.3 Referencias

- Especificación de Requisitos de Software (SRS) de Inventory Manager, v1.0.
- Parcial 1: *Inventory Manager: Especificación de Requerimientos, Diseño de Interfaces y Modelo de Datos* (12/11/2026).
- Entregable del Taller N.º 9: diseño de interfaces y flujo de navegación (11/11/2026).
- Script `inventory_manager_schema.sql` y diagrama entidad-relación del proyecto.
- IEEE 1016-2009, *Systems design — Software design descriptions*.
- Brown, S. *The C4 model for visualising software architecture*. https://c4model.com
- OWASP, *Application Security Verification Standard (ASVS)*. https://owasp.org/www-project-application-security-verification-standard/

### 1.4 Notación y visión general

La arquitectura se muestra en tres niveles C4 (Contexto, Contenedores y Componentes) escritos en Mermaid, y las interacciones críticas en diagramas de secuencia. Los códigos usados son: **AD** decisión arquitectónica, **M** módulo, **T** componente transversal y **AJ** ajuste propuesto al modelo de datos.

La sección 2 presenta el contexto y las decisiones; la 3, la arquitectura; la 4, el diseño detallado; la 5, los datos; la 6, las interfaces; la 7, la trazabilidad con el SRS; y los apéndices reúnen los diagramas, el esquema y la API.

## 2. Contexto y decisiones de diseño

### 2.1 Contexto del sistema

Inventory Manager es una aplicación web usada por cinco roles predeterminados (Administrador, Encargado de inventario, Operador, Vendedor / Cajero y Auditor / Consulta) y por roles personalizados de cada negocio. El único sistema externo es un servicio de correo SMTP, necesario para recuperar la contraseña y enviar el resumen semanal.

### 2.2 Stakeholders y preocupaciones

| Stakeholder | Preocupación principal | Requisitos asociados |
| --- | --- | --- |
| Dueño o administrador del negocio | Aprender rápido y confiar en los datos | RNF-01 a RNF-05, RNF-16 |
| Encargado, operador y cajero | Registrar movimientos sin errores y con rapidez | RF-33 a RF-35, RNF-09 |
| Auditor | Historial que no se pueda alterar | RF-55, RNF-19 |
| Equipo de desarrollo | Arquitectura simple de construir, probar y mantener | RNF-22 |
| Docente evaluador | Trazabilidad entre requisitos, diseño y pruebas | Sección 7 |
| Operador de la plataforma | Disponibilidad, copias de seguridad y seguridad | RNF-12, RNF-17, RNF-18 |

### 2.3 Restricciones de diseño

- MySQL 8.0 con motor InnoDB, llaves foráneas y restricciones de integridad (RNF-21).
- Prototipo de interfaces en HTML5 y CSS3 sin frameworks (RNF-20): la interfaz final debe reutilizar su estructura y sus hojas de estilo.
- HTTPS con TLS 1.2 o superior y permisos verificados en el servidor (RNF-12, RNF-14).
- Equipo de tres personas y calendario académico: se prefiere una arquitectura simple de operar.

### 2.4 Decisiones arquitectónicas

| ID | Decisión | Alternativas descartadas | Justificación |
| --- | --- | --- | --- |
| AD-01 | Monolito modular en capas | Microservicios; serverless | RNF-10 pide 50 negocios y 100 usuarios concurrentes, sin escalado independiente por módulo. RNF-16 (ACID) es más simple con una sola base transaccional. RNF-22 pide módulos por carpeta. Un solo despliegue favorece RNF-17. |
| AD-02 | Aplicación web de una página (React y TypeScript) que consume la API | Plantillas renderizadas en servidor | La matriz UI→API y el OpenAPI del curso suponen interfaz y API separadas. Reutiliza el HTML y CSS del prototipo (RNF-02) y es responsiva (RNF-06). |
| AD-03 | API REST en JSON, versionada (`/api/v1`) y documentada con OpenAPI 3 | GraphQL | Es el estándar que pide el curso (RI-06) y es fácil de probar y mapear a pantallas. |
| AD-04 | Backend en Node.js con TypeScript y NestJS | Laravel; Django; Express sin framework | Módulos, guards e interceptores nativos (RF-07, RNF-14, RF-55), validación declarativa (VAL de las HU) y OpenAPI generado. Un solo lenguaje en cliente y servidor reduce la curva de aprendizaje. |
| AD-05 | MySQL 8.0 con TypeORM (migraciones, transacciones y bloqueo pesimista) | Prisma | Exigido por RNF-21; el bloqueo `SELECT ... FOR UPDATE` protege las existencias (RNF-16). |
| AD-06 | Sesiones en servidor (tabla `sesion`) con cookie HttpOnly | JWT sin estado | HU-04 y HU-30 exigen invalidar sesiones al instante; RNF-13 exige expirar por inactividad. |
| AD-07 | Multiempresa con base compartida y columna `negocio_id` | Una base o un esquema por negocio | RNF-10 (50 negocios) no justifica la complejidad de varias bases. El aislamiento (RNF-15) se garantiza en una única capa de acceso a datos. |
| AD-08 | Autorización RBAC por permiso (módulo, acción) verificada por un guard en cada endpoint | Ocultar opciones solo en la interfaz | RNF-14 y RF-45. |
| AD-09 | El estado del producto se calcula, no se almacena | Columna `estado_stock` | Evita incoherencias con las existencias (RN-01, RF-17). |
| AD-10 | Despliegue con Docker Compose detrás de Nginx con TLS | Instalación manual | Entornos reproducibles, HTTPS (RNF-12) y recuperación rápida (RNF-17). |
| AD-11 | Exportación a PDF y Excel en el servidor | Exportar desde el navegador | Se exporta exactamente lo filtrado (HU-35) y se valida el permiso en el servidor. |
| AD-12 | Auditoría con un interceptor global que escribe en `bitacora_actividad` | Registro manual en cada servicio | Cobertura uniforme de RF-55 y RNF-19. |
| AD-13 | Pruebas automatizadas (Jest, Supertest, Playwright, k6) con integración continua en GitHub Actions | Solo pruebas manuales | Permite verificar RNF-08 a RNF-10 y mantener la trazabilidad con el plan de pruebas. |

### 2.5 Tecnologías seleccionadas

| Capa | Tecnología | Uso |
| --- | --- | --- |
| Cliente | React, TypeScript y Vite | Interfaz responsiva |
| Estilos | `variables.css`, `main.css` y `responsive.css` del prototipo | Guía de estilos única |
| API | Node.js (LTS vigente) y NestJS | Reglas de negocio y seguridad |
| Datos | MySQL 8.0 (InnoDB) y TypeORM | Persistencia y transacciones |
| Seguridad | bcrypt, helmet, class-validator | Hash de contraseñas, cabeceras y validación |
| Correo | Nodemailer | Envío por SMTP |
| Reportes | pdfkit y exceljs | Exportación a PDF y Excel |
| Tareas | @nestjs/schedule | Resumen semanal y limpieza de enlaces vencidos |
| Calidad | Jest, Supertest, Playwright, k6, GitHub Actions | Pruebas y CI |
| Operación | Docker, Docker Compose y Nginx | Despliegue y TLS |
| Documentación | OpenAPI 3, Swagger UI y Mermaid | API y diagramas |

## 3. Arquitectura del sistema

### 3.1 Arquitectura general

El sistema es un monolito modular en capas: una aplicación web de una página que consume una API REST, que a su vez escribe en una única base MySQL. Las dependencias van siempre hacia abajo.

| Capa | Responsabilidad | Elementos |
| --- | --- | --- |
| Presentación | Pantallas, navegación y validación inmediata | Aplicación web (React) |
| API | Recibir peticiones, validar entradas (VAL) y devolver errores (EX) | Controladores, DTO, guards |
| Aplicación | Orquestar casos de uso y transacciones | Servicios de cada módulo |
| Dominio | Reglas de negocio (RN) | Entidades y políticas (estado, consecutivo, existencias) |
| Infraestructura | Persistencia, correo y exportación | Repositorios TypeORM, Nodemailer, pdfkit, exceljs |

### 3.2 Contexto (C4 nivel 1)

```mermaid
C4Context
  title Contexto del sistema Inventory Manager
  Person(admin, "Administrador", "Gestiona negocio, usuarios y configuración")
  Person(enc, "Encargado de inventario", "Gestiona catálogo, existencias y movimientos")
  Person(oper, "Operador y Vendedor", "Registra entradas y salidas")
  Person(aud, "Auditor", "Consulta información y reportes")
  System(im, "Inventory Manager", "Gestión de inventarios multiempresa")
  System_Ext(smtp, "Servicio de correo SMTP", "Recuperación de contraseña y resumen semanal")
  Rel(admin, im, "Administra", "HTTPS")
  Rel(enc, im, "Gestiona inventario", "HTTPS")
  Rel(oper, im, "Registra movimientos", "HTTPS")
  Rel(aud, im, "Consulta", "HTTPS")
  Rel(im, smtp, "Envía correos", "SMTP")
```

### 3.3 Contenedores (C4 nivel 2)

```mermaid
C4Container
  title Contenedores de Inventory Manager
  Person(user, "Usuario", "Cualquier rol del negocio activo")
  System_Boundary(im, "Inventory Manager") {
    Container(spa, "Aplicación web", "React, TypeScript", "Interfaz responsiva basada en el prototipo")
    Container(api, "API REST", "Node.js, NestJS", "Reglas de negocio, seguridad, reportes y auditoría")
    ContainerDb(db, "Base de datos", "MySQL 8.0 InnoDB", "19 tablas más los ajustes AJ-01 a AJ-05")
  }
  System_Ext(smtp, "Servidor SMTP", "Correo")
  Rel(user, spa, "Usa", "HTTPS")
  Rel(spa, api, "Llama", "JSON sobre HTTPS")
  Rel(api, db, "Lee y escribe", "SQL en transacciones")
  Rel(api, smtp, "Envía correos", "SMTP")
```

### 3.4 Componentes de la API (C4 nivel 3)

```mermaid
C4Component
  title Componentes de la API REST
  Container(spa, "Aplicación web", "React")
  ContainerDb(db, "Base de datos", "MySQL 8.0")
  Container_Boundary(api, "API REST (NestJS)") {
    Component(guard, "Guards de sesión, negocio y permisos", "T-01", "Valida sesión, negocio activo y permiso en cada petición")
    Component(auth, "Autenticación y sesión", "M-01", "Login, bloqueo, recuperación y cierre de sesión")
    Component(cat, "Catálogo", "M-03 a M-06", "Productos, categorías, proveedores y almacenes")
    Component(inv, "Inventario y movimientos", "M-07 y M-08", "Existencias, entradas, salidas y ajustes")
    Component(adm, "Administración", "M-09, M-10 y M-12", "Usuarios, roles, permisos y configuración")
    Component(rep, "Dashboard y reportes", "M-02 y M-11", "Indicadores, reportes y exportación")
    Component(aud, "Auditoría y notificaciones", "M-02 y M-13", "Bitácora y alertas")
    Component(repo, "Repositorios", "TypeORM", "Acceso a datos siempre filtrado por negocio")
  }
  Rel(spa, guard, "Peticiones REST", "JSON")
  Rel(guard, auth, "Valida sesión")
  Rel(guard, cat, "Autoriza")
  Rel(guard, inv, "Autoriza")
  Rel(guard, adm, "Autoriza")
  Rel(guard, rep, "Autoriza")
  Rel(inv, aud, "Genera alertas y bitácora")
  Rel(cat, repo, "Usa")
  Rel(inv, repo, "Usa")
  Rel(adm, repo, "Usa")
  Rel(rep, repo, "Usa")
  Rel(repo, db, "SQL")
```

### 3.5 Despliegue

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS 443| P[Nginx con TLS]
  subgraph S[Servidor con Docker Compose]
    P --> W[Contenedor web: aplicación estática]
    P --> A[Contenedor api: NestJS]
    A --> D[(MySQL 8.0)]
    B[Tarea de respaldo diario] --> D
  end
  A -->|SMTP| M[Servidor de correo]
  B --> V[(Copias con retención de 30 días)]
```

Nginx termina TLS (RNF-12) y reparte el tráfico. La base de datos no se expone fuera de la red interna. El respaldo diario con `mysqldump` conserva 30 días (RNF-18).

### 3.6 Módulos y responsabilidades

| Código | Módulo | Responsabilidad | RF |
| --- | --- | --- | --- |
| M-01 | Autenticación y sesión | Login, bloqueo, recuperación, sesiones y cambio de negocio | RF-01 a RF-07 |
| M-02 | Dashboard y notificaciones | Indicadores, gráfica y alertas | RF-08 a RF-11 |
| M-03 | Productos | Catálogo y estado calculado | RF-12 a RF-17 |
| M-04 | Categorías | Clasificación con jerarquía | RF-18 a RF-21 |
| M-05 | Proveedores | Datos de contacto y productos asociados | RF-22 a RF-25 |
| M-06 | Almacenes | Bodegas y puntos de venta | RF-26 a RF-29 |
| M-07 | Inventario | Existencias, disponibilidad y ajustes | RF-30 a RF-32 |
| M-08 | Movimientos | Entradas, salidas, historial y consecutivo | RF-33 a RF-38 |
| M-09 | Usuarios | Alta, edición y desactivación | RF-39 a RF-42 |
| M-10 | Roles y permisos | Roles y matriz de permisos | RF-43 a RF-46 |
| M-11 | Reportes | Reportes filtrados y exportación | RF-47 a RF-51 |
| M-12 | Configuración y perfil | Datos del negocio, alertas y perfil | RF-52 a RF-54 |
| M-13 | Auditoría | Bitácora de acciones | RF-55 |
| T-01 | Sesión, negocio y permisos | Guards en cada endpoint | RF-07, RNF-14, RNF-15 |
| T-02 | Validación y errores | DTO, códigos 400, 401, 403, 404, 409 y 422 | VAL y EX de las HU |
| T-03 | Correo | Recuperación y resumen semanal | RF-03, RF-53 |
| T-04 | Exportación | PDF y Excel | RF-51 |

## 4. Diseño detallado

### 4.1 Estructura del proyecto

El código se organiza por módulo (RNF-22), tanto en la API como en la interfaz.

```text
inventory-manager/
├── web/                      Aplicación web (React)
│   └── src/ pages/ components/ styles/ api/
├── api/                      API REST (NestJS)
│   └── src/
│       ├── modules/          auth, dashboard, products, categories, suppliers,
│       │                     warehouses, inventory, movements, users, roles,
│       │                     reports, settings, audit
│       ├── common/           guards, interceptors, filters, dto
│       └── database/         entities, migrations
├── docker-compose.yml
└── docs/                     SRS, SDD, plan de pruebas y manuales
```

### 4.2 Diseño de la interfaz de usuario

La interfaz final conserva la estructura del prototipo del Taller N.º 9: barra lateral fija de 240 px, barra superior con negocio activo, campana y menú de usuario, migas de pan y diseño responsivo bajo 900 px. Los colores, la tipografía y los componentes (botones, etiquetas de estado, tarjetas y modales) vienen de `variables.css`, `main.css` y `responsive.css`.

Cada pantalla debe contemplar cuatro estados: cargando, con datos, vacía (mensajes como «No se encontraron productos») y con error (mensajes EX de las historias de usuario).

| Módulo | Rutas de la aplicación | Pantallas del prototipo |
| --- | --- | --- |
| Autenticación | `/`, `/login`, `/negocios` | index, login, select-business |
| Dashboard | `/dashboard` (según tipo de negocio) | dashboard, dashboard-super, dashboard-vet |
| Productos | `/productos`, `/productos/nuevo`, `/productos/:id`, `/productos/:id/editar` | 6 pantallas |
| Categorías | `/categorias`, `/categorias/nueva`, `/categorias/:id/editar` | 5 pantallas |
| Proveedores | `/proveedores`, `/proveedores/nuevo`, `/proveedores/:id` | 3 pantallas |
| Almacenes | `/almacenes`, `/almacenes/nuevo`, `/almacenes/:id` | 3 pantallas |
| Inventario | `/inventario`, `/inventario/:productoId`, `/inventario/ajuste` | stock, stock-detail, adjustment |
| Movimientos | `/movimientos`, `/movimientos/entrada`, `/movimientos/salida`, `/movimientos/:id` | 4 pantallas |
| Usuarios | `/usuarios`, `/usuarios/nuevo`, `/usuarios/:id`, `/usuarios/:id/editar` | 4 pantallas |
| Roles y permisos | `/roles`, `/roles/nuevo`, `/roles/:id`, `/roles/:id/permisos` | 4 pantallas |
| Reportes, configuración y perfil | `/reportes`, `/configuracion`, `/perfil` | reports, settings, profile |

### 4.3 Diseño de la API

| Convención | Definición |
| --- | --- |
| Base y formato | `/api/v1`, JSON en UTF-8, fechas AAAA-MM-DD y marcas de tiempo en ISO 8601 |
| Autenticación | Cookie de sesión HttpOnly; el negocio activo se guarda en la sesión, nunca en la URL (RN-03) |
| Listados | `?page=1&size=10`, filtros por parámetro y `sort=campo,asc` |
| Cambios de estado | `PATCH /{recurso}/{id}/estado` (desactivar y reactivar, sin borrar) |
| Errores | `{ "codigo", "mensaje", "campos": [{ "campo", "detalle" }] }` con los códigos HTTP de la sección 4.5 |

| Módulo | Endpoints principales | HU |
| --- | --- | --- |
| M-01 | `POST /auth/login`, `POST /auth/logout`, `POST /auth/recuperar`, `POST /auth/restablecer`, `GET /auth/negocios`, `POST /auth/negocio-activo`, `GET /auth/me` | 01 a 04, 37 |
| M-02 | `GET /dashboard`, `GET /notificaciones`, `PATCH /notificaciones/{id}/leida` | 05, 06 |
| M-03 | `GET /productos`, `POST /productos`, `GET /productos/{id}`, `PUT /productos/{id}`, `PATCH /productos/{id}/estado` | 07 a 11 |
| M-04 | `GET /categorias`, `POST /categorias`, `PUT /categorias/{id}`, `PATCH /categorias/{id}/estado` | 12 a 14 |
| M-05 | `GET /proveedores`, `POST /proveedores`, `GET /proveedores/{id}`, `PUT /proveedores/{id}`, `PATCH /proveedores/{id}/estado` | 15 a 17 |
| M-06 | `GET /almacenes`, `POST /almacenes`, `GET /almacenes/{id}`, `PUT /almacenes/{id}`, `PATCH /almacenes/{id}/estado` | 18 a 20 |
| M-07 | `GET /existencias`, `GET /existencias/productos/{id}`, `POST /ajustes` | 21 a 23 |
| M-08 | `GET /movimientos`, `GET /movimientos/{id}`, `POST /movimientos/entradas`, `POST /movimientos/salidas`, `POST /movimientos/{id}/anular` (propuesto) | 24 a 27 |
| M-09 | `GET /usuarios`, `POST /usuarios`, `GET /usuarios/{id}`, `PUT /usuarios/{id}`, `PATCH /usuarios/{id}/estado` | 28 a 30 |
| M-10 | `GET /roles`, `POST /roles`, `GET /roles/{id}`, `GET /roles/{id}/permisos`, `PUT /roles/{id}/permisos`, `DELETE /roles/{id}` (propuesto) | 31 a 33 |
| M-11 | `GET /reportes/inventario`, `GET /reportes/stock-bajo`, `GET /reportes/movimientos`, `GET /reportes/entradas-salidas`, `GET /reportes/exportar?formato=pdf` o `xlsx` | 34, 35 |
| M-12 | `GET /negocio`, `PUT /negocio` | 36 |
| M-13 | `GET /bitacora` (solo lectura, propuesto) | RF-55 |

Ejemplo de una operación crítica (registrar salida, HU-25):

```json
POST /api/v1/movimientos/salidas
{ "productoId": 12, "almacenId": 1, "cantidad": 48, "motivoId": 1,
  "fecha": "2026-11-03", "observaciones": "Venta de mostrador" }

201 Created
{ "id": 2, "numero": "MOV-0002", "tipo": "SALIDA", "estado": "COMPLETADO" }

422 Unprocessable Entity
{ "codigo": "EXISTENCIAS_INSUFICIENTES", "mensaje": "Solo hay 30 unidades disponibles",
  "campos": [{ "campo": "cantidad", "detalle": "Máximo 30" }] }
```

### 4.4 Diseño de seguridad

| Control | Mecanismo | Requisito |
| --- | --- | --- |
| Contraseñas | Hash con bcrypt (factor de costo configurable, mínimo 10); nunca se devuelven ni se registran | RNF-11, RN-28.2 |
| Bloqueo de cuenta | Contador de intentos fallidos y fecha de fin de bloqueo (AJ-01): 5 intentos, 15 minutos | RNF-13 |
| Sesión | Cookie HttpOnly, Secure y SameSite=Lax; expira a los 30 minutos de inactividad o a los 7 días con «Recordar sesión»; se elimina al cerrar sesión o desactivar al usuario | RNF-13, HU-04, HU-30 |
| Autorización | Guard que verifica sesión, negocio activo y permiso (módulo, acción) en cada endpoint | RNF-14, RF-45 |
| Aislamiento por negocio | Los repositorios agregan siempre `negocio_id` de la sesión; un recurso de otro negocio responde 404 | RNF-15 |
| Entradas | DTO validados con class-validator; consultas parametrizadas por el ORM (contra inyección SQL); escape de salida en la interfaz (contra XSS) | VAL de las HU |
| CSRF | SameSite en la cookie y token anti-CSRF en operaciones que modifican datos | RNF-14 |
| Archivos | Solo JPG o PNG; máximo 2 MB (producto) y 1 MB (logo); se valida el tipo real del archivo | VAL-08.7, VAL-36.6 |
| Abuso | Límite de peticiones por IP en login y recuperación; respuesta idéntica exista o no la cuenta | EX-02.1 |
| Transporte y cabeceras | HTTPS con TLS 1.2 o superior; cabeceras de seguridad con helmet | RNF-12 |
| Secretos | Variables de entorno; el archivo `.env` no se versiona | RNF-12 |
| Datos personales | Solo los datos necesarios y sin exponerlos en registros ni en errores | Ley 1581 de 2012 |

### 4.5 Manejo de errores y excepciones

| Código HTTP | Cuándo se usa | Ejemplo |
| --- | --- | --- |
| 400 | Formato inválido en un campo (VAL) | Correo sin formato válido |
| 401 | Sin sesión o credenciales incorrectas | EX-01.1 |
| 403 | Sin permiso o cuenta inactiva | EX-01.2, EX-25.3 |
| 404 | Recurso inexistente o de otro negocio | EX-09.1 |
| 409 | Conflicto con datos existentes o concurrencia | SKU duplicado (EX-08.1), EX-10.3 |
| 422 | Regla de negocio incumplida | EX-25.1, EX-08.2 |
| 423 | Cuenta bloqueada | EX-01.3 |
| 429 | Demasiadas peticiones | Intentos repetidos de login |
| 500 | Error inesperado | Mensaje genérico; la transacción se revierte (EX-24.4, EX-25.4) |

Un filtro global de excepciones convierte cualquier error en el formato de la sección 4.3. Toda operación que modifica existencias corre en una transacción: si algo falla, se revierte completa y ninguna existencia cambia (RNF-16).

### 4.6 Diseño de las operaciones críticas

**Registrar una salida (HU-25).** El bloqueo de la fila de existencia impide que dos salidas simultáneas dejen el inventario en negativo.

```mermaid
sequenceDiagram
  actor U as Usuario
  participant W as Aplicación web
  participant A as API
  participant D as MySQL
  U->>W: Completa «Registrar salida»
  W->>A: POST /api/v1/movimientos/salidas
  A->>A: Valida sesión, negocio activo y permiso de salidas
  A->>D: BEGIN
  A->>D: SELECT existencia FOR UPDATE
  alt Existencias insuficientes
    A->>D: ROLLBACK
    A-->>W: 422 Solo hay N unidades disponibles
  else Existencias suficientes
    A->>D: UPDATE negocio (siguiente consecutivo)
    A->>D: INSERT movimiento y movimiento_detalle
    A->>D: UPDATE existencia
    A->>D: INSERT notificacion si aplica
    A->>D: INSERT bitacora_actividad
    A->>D: COMMIT
    A-->>W: 201 MOV-XXXX
  end
  W-->>U: Detalle del movimiento con mensaje de éxito
```

**Iniciar sesión (HU-01).**

```mermaid
sequenceDiagram
  actor U as Usuario
  participant W as Aplicación web
  participant A as API
  participant D as MySQL
  U->>W: Correo, contraseña y «Recordar sesión»
  W->>A: POST /api/v1/auth/login
  A->>D: Busca usuario por correo
  alt Cuenta bloqueada o inactiva
    A-->>W: 423 o 403 con el mensaje correspondiente
  else Contraseña incorrecta
    A->>D: intentos_fallidos + 1 (bloquea 15 min al llegar a 5)
    A-->>W: 401 mensaje genérico
  else Credenciales válidas
    A->>D: Reinicia intentos, guarda último acceso y crea la sesión
    A-->>W: 200 y cookie HttpOnly
  end
  W-->>U: Muestra «Selecciona un negocio» o el error
```

| Operación | Diseño |
| --- | --- |
| Consecutivo (RF-35) | Dentro de la transacción: `UPDATE negocio SET consecutivo_movimiento = LAST_INSERT_ID(consecutivo_movimiento + 1)`; el número es `MOV-` más el valor con cuatro dígitos. El bloqueo de la fila del negocio evita duplicados y huecos. |
| Orden de bloqueos | Siempre negocio, luego existencias ordenadas por id, para evitar interbloqueos. |
| Estado del producto (RF-17) | Se calcula en la consulta: Agotado si el total es 0, Stock bajo si es menor o igual al mínimo, Disponible en los demás casos (AD-09). |
| Alertas (RF-11) | Después de cada movimiento, si el negocio las tiene activas y no existe una alerta no leída del mismo producto y tipo, se crea `STOCK_BAJO` o `AGOTADO`. |
| Anulación (RN-06) | Crea un movimiento inverso, marca el original como ANULADO y responde 409 si el reverso dejaría existencias negativas. |
| Cierre de sesión (RN-04.1) | Elimina la fila de `sesion`; al desactivar un usuario se eliminan todas sus sesiones (HU-30). |
| Bitácora (RF-55) | Un interceptor registra usuario, acción, entidad y descripción de cada operación que modifica datos. |

## 5. Diseño de datos

### 5.1 Modelo conceptual y lógico

El modelo relacional tiene 19 tablas: 4 catálogos (`tipo_negocio`, `unidad_medida`, `motivo_movimiento`, `permiso`), 5 de seguridad y acceso (`negocio`, `usuario`, `rol`, `usuario_negocio`, `rol_permiso`), 4 de catálogo del negocio (`categoria`, `proveedor`, `producto`, `almacen`), 3 de inventario (`existencia`, `movimiento`, `movimiento_detalle`) y 3 de apoyo (`notificacion`, `bitacora_actividad`, `recuperacion_contrasena`). Las relaciones N:M se resuelven con `usuario_negocio`, `rol_permiso`, `existencia` y `movimiento_detalle`. El diagrama entidad-relación completo está en el Anexo B.

### 5.2 Modelo físico

- MySQL 8.0, motor InnoDB, juego de caracteres utf8mb4.
- Identificadores enteros sin signo autoincrementales; valores monetarios en `DECIMAL(12,2)`; estados como `ENUM`.
- Llaves foráneas con `ON DELETE RESTRICT`: los registros no se borran, se desactivan (RD-08).

Índices recomendados, además de las llaves y las restricciones únicas del script (RNF-08):

| Tabla | Índice | Consulta que acelera |
| --- | --- | --- |
| `producto` | (`negocio_id`, `nombre`) y (`negocio_id`, `categoria_id`, `estado`) | Listado con búsqueda y filtros (RF-13) |
| `existencia` | (`almacen_id`) | Existencias por almacén (RF-28, RF-30) |
| `movimiento` | (`negocio_id`, `fecha`) y (`negocio_id`, `tipo`, `fecha`) | Historial y reportes (RF-36, RF-47) |
| `movimiento_detalle` | (`producto_id`) | Historial de un producto (RF-14) |
| `notificacion` | (`negocio_id`, `creada_en`) | Campana de alertas (RF-11) |
| `bitacora_actividad` | (`negocio_id`, `creada_en`) | Consulta de auditoría (RF-55) |
| `usuario_negocio` | (`negocio_id`, `estado`) | Listado de usuarios (RF-40) |

### 5.3 Diccionario de datos

El diccionario campo por campo (tipos, llaves y restricciones) está en las Tablas 5 a 23 del Parcial 1 y se reproduce en el Anexo B. Resumen:

| Tabla | Propósito | Unicidad |
| --- | --- | --- |
| `tipo_negocio` | Catálogo de tipos de negocio | `nombre` |
| `unidad_medida` | Catálogo de unidades | `nombre` |
| `motivo_movimiento` | Motivos de salidas y ajustes | (`tipo`, `nombre`) |
| `permiso` | Permisos por módulo y acción | (`modulo`, `accion`) |
| `negocio` | Empresa y preferencias | `nit` |
| `usuario` | Personas que usan el sistema | `correo` |
| `rol` | Roles predeterminados y por negocio | (`negocio_id`, `nombre`) |
| `usuario_negocio` | Usuario, negocio y rol | (`usuario_id`, `negocio_id`) |
| `rol_permiso` | Permisos de cada rol | PK compuesta |
| `categoria` | Clasificación con jerarquía | (`negocio_id`, `nombre`) |
| `proveedor` | Proveedores del negocio | (`negocio_id`, tipo y número de identificación) |
| `producto` | Catálogo del negocio | (`negocio_id`, `sku`) |
| `almacen` | Bodegas y puntos de venta | (`negocio_id`, `codigo`) |
| `existencia` | Cantidad por producto y almacén | (`producto_id`, `almacen_id`) |
| `movimiento` | Encabezado de cada operación | (`negocio_id`, `numero`) |
| `movimiento_detalle` | Productos y cantidades del movimiento | (`movimiento_id`, `producto_id`) |
| `notificacion` | Alertas | n. a. |
| `bitacora_actividad` | Auditoría | n. a. |
| `recuperacion_contrasena` | Enlaces de recuperación | `token_hash` |

### 5.4 Reglas de integridad

| Regla | Dónde se aplica |
| --- | --- |
| Existencias nunca negativas (RN-07) | `CHECK (cantidad_actual >= 0)` y validación previa en el servicio |
| Precio de venta mayor o igual al de compra; stock máximo mayor o igual al mínimo (RN de HU-08) | `CHECK` en `producto` y validación en el DTO |
| SKU, código de almacén, NIT, correo y consecutivo únicos | Restricciones `UNIQUE` |
| Cantidad de movimiento mayor que cero | `CHECK (cantidad > 0)` |
| Movimientos inmutables (RN-06) | El servicio no expone edición ni borrado; solo anulación |
| Último administrador activo (RN-09), categoría o proveedor con productos activos (RN-08) | Servicio, dentro de una transacción |
| Aislamiento por negocio (RN-03) | Repositorios y `negocio_id` obligatorio en las tablas de datos |

### 5.5 Ajustes propuestos al modelo

Los siguientes ajustes parten del script actual; resuelven los puntos abiertos del SRS (sección 6.3) y quedan sujetos a aprobación del equipo.

| ID | Ajuste | Motivo |
| --- | --- | --- |
| AJ-01 | Agregar a `usuario` las columnas `intentos_fallidos` (entero, 0 por defecto) y `bloqueado_hasta` (fecha y hora, nulo) | RNF-13, RD-12 |
| AJ-02 | Crear la tabla `sesion` (hash del token como PK, `usuario_id`, `negocio_id`, `ultima_actividad`, `expira_en`, `recordar`) | AD-06, HU-04, HU-30 |
| AJ-03 | Agregar `negocio.consecutivo_movimiento` (entero sin signo, 0 por defecto) | RF-35, RN-07 |
| AJ-04 | Agregar `movimiento.movimiento_anulado_id` (FK opcional a `movimiento`) | Trazabilidad de la anulación (RN-06) |
| AJ-05 | Crear `notificacion_lectura` (`notificacion_id`, `usuario_id`, `leida_en`) y retirar `notificacion.leida` | Lectura por usuario, no por negocio |
| AJ-06 | Crear los índices de la sección 5.2 | RNF-08 |

Con AJ-02 y AJ-05 el modelo pasa de 19 a 21 tablas.

### 5.6 Resolución de los puntos abiertos del SRS

| Punto (SRS 6.3) | Propuesta de diseño |
| --- | --- |
| 1. Bloqueo de cuenta sin columnas | AJ-01 |
| 2. Traslados sin historia que los cree | Fuera de la versión 1.0: la tabla ya admite el tipo TRASLADO y se crearán en una fase posterior; la alerta de traslado pendiente se activa entonces |
| 3. Bitácora sin pantalla | Endpoint `GET /bitacora` de solo lectura y una pantalla para el Administrador (nueva HU a definir) |
| 4. Anulación de movimientos | Movimiento inverso y estado ANULADO en el original, con AJ-04 |
| 5. Formato de fechas | La API usa AAAA-MM-DD y la interfaz muestra ese formato con un componente de fecha propio, no el del navegador |
| 6. Eliminación de roles personalizados | `DELETE /roles/{id}` solo para roles personalizados sin usuarios; falta agregar la historia o retirar la regla RN-32.3 |
| 7. Notificaciones por negocio | AJ-05 |
| 8. Nuevo: estado por producto o por almacén | El estado del producto usa el total de sus almacenes (listado, dashboard y alertas); la pantalla de Inventario lo calcula por almacén con el mismo mínimo. A confirmar con el equipo |

## 6. Diseño de interfaces

### 6.1 Interfaces de usuario

Las 41 pantallas del prototipo se convierten en las rutas de la sección 4.2. El flujo se mantiene: inicio, inicio de sesión, selección de negocio, dashboard según el tipo de negocio y, desde la barra lateral, cada módulo con su listado y sus pantallas de registro, edición y detalle. Los nombres de los archivos del prototipo (por ejemplo, `product-create.html`) sirven de referencia para nombrar los componentes.

### 6.2 Interfaces entre módulos

| Origen | Destino | Interacción | Mecanismo |
| --- | --- | --- | --- |
| M-08 Movimientos | M-07 Inventario | Actualizar existencias y validar disponibilidad | Servicio compartido, misma transacción |
| M-08 Movimientos | M-02 Notificaciones | Crear alertas de stock bajo o agotado | Evento interno después del `COMMIT` |
| Todos los módulos que modifican datos | M-13 Auditoría | Registrar la acción | Interceptor global |
| M-03 Productos | M-04 Categorías, M-05 Proveedores | Validar que estén activos | Servicio de consulta |
| T-01 Guards | M-09 Usuarios, M-10 Roles | Obtener el rol y los permisos del usuario en el negocio activo | Consulta con caché por sesión |
| M-11 Reportes | M-07, M-08 | Consultas de solo lectura | Repositorios |
| M-12 Configuración | M-02 Notificaciones | La preferencia `alerta_stock_bajo` activa o apaga las alertas | Lectura del negocio |
| M-01 Autenticación | T-03 Correo | Enviar el enlace de recuperación | Servicio de correo |

### 6.3 Interfaces con sistemas externos

| Sistema | Uso | Diseño |
| --- | --- | --- |
| Servidor SMTP | Recuperación de contraseña y resumen semanal (RF-03, RF-53) | Nodemailer configurado por variables de entorno; el envío no bloquea ni revierte la operación del usuario y se reintenta si falla |
| MySQL 8.0 | Persistencia | TypeORM con reserva de conexiones y migraciones versionadas |
| Bibliotecas pdfkit y exceljs | Archivos de reportes | Se generan en el servidor con el nombre del negocio, la fecha y el usuario (RN-35.3) |
| Navegador | Cliente | Chrome, Edge, Firefox y Safari en sus dos últimas versiones (RNF-07) |

## 7. Trazabilidad de diseño

### 7.1 Requisitos funcionales y diseño

Los ajustes propuestos (sección 5.5) se marcan con un asterisco.

| Módulo | RF | Componente | Endpoints | Tablas |
| --- | --- | --- | --- | --- |
| M-01 | RF-01 a RF-07 | Autenticación y guards | `/auth/*` | `usuario`, `usuario_negocio`, `rol`, `recuperacion_contrasena`, `sesion`\* |
| M-02 | RF-08 a RF-11 | Dashboard y notificaciones | `/dashboard`, `/notificaciones` | `producto`, `existencia`, `movimiento`, `notificacion`, `bitacora_actividad` |
| M-03 | RF-12 a RF-17 | Productos | `/productos` | `producto`, `categoria`, `proveedor`, `unidad_medida` |
| M-04 | RF-18 a RF-21 | Categorías | `/categorias` | `categoria` |
| M-05 | RF-22 a RF-25 | Proveedores | `/proveedores` | `proveedor`, `producto` |
| M-06 | RF-26 a RF-29 | Almacenes | `/almacenes` | `almacen`, `existencia`, `usuario` |
| M-07 | RF-30 a RF-32 | Inventario | `/existencias`, `/ajustes` | `existencia`, `movimiento`, `movimiento_detalle`, `motivo_movimiento` |
| M-08 | RF-33 a RF-38 | Movimientos | `/movimientos` | `movimiento`, `movimiento_detalle`, `existencia`, `proveedor`, `motivo_movimiento` |
| M-09 | RF-39 a RF-42 | Usuarios | `/usuarios` | `usuario`, `usuario_negocio`, `rol` |
| M-10 | RF-43 a RF-46 | Roles y permisos | `/roles` | `rol`, `rol_permiso`, `permiso` |
| M-11 | RF-47 a RF-51 | Reportes | `/reportes` | `producto`, `existencia`, `movimiento`, `movimiento_detalle`, `categoria`, `almacen` |
| M-12 | RF-52 a RF-54 | Configuración y perfil | `/negocio`, `/auth/me` | `negocio`, `tipo_negocio`, `usuario`, `usuario_negocio` |
| M-13 | RF-55 | Auditoría | `/bitacora` | `bitacora_actividad` |

### 7.2 Requisitos no funcionales y diseño

| RNF | Mecanismo de diseño | Sección |
| --- | --- | --- |
| RNF-01 | Diseño común con barra lateral y barra superior fijas; todas las rutas a máximo dos clics del dashboard | 4.2 |
| RNF-02 | Reutilización de las hojas de estilo del prototipo | 2.5, 4.2 |
| RNF-03 | Componente de mensaje de éxito o error en cada formulario | 4.2 |
| RNF-04 | Idioma español, moneda en pesos colombianos y componente de fecha AAAA-MM-DD | 4.2, 5.6 |
| RNF-05 | Etiquetas asociadas a cada campo y paleta verificada con una herramienta de contraste | 4.2 |
| RNF-06 | CSS responsivo de 360 px a 1920 px | 4.2 |
| RNF-07 | Pruebas de interfaz en los cuatro navegadores con Playwright | AD-13 |
| RNF-08 | Paginación de 10 en 10, filtros en SQL e índices | 5.2 |
| RNF-09 | Transacciones cortas y bloqueo solo de las filas necesarias | 4.6 |
| RNF-10 | API sin estado en memoria (la sesión vive en la base), lo que permite varias instancias detrás de Nginx; pruebas de carga con k6 | AD-01, 3.5 |
| RNF-11 | bcrypt | 4.4 |
| RNF-12 | TLS en Nginx y cabeceras de seguridad | 3.5, 4.4 |
| RNF-13 | AJ-01 y AJ-02 | 4.4 |
| RNF-14 | Guard de permisos en cada endpoint | 4.4 |
| RNF-15 | Repositorios filtrados por `negocio_id` | AD-07, 4.4 |
| RNF-16 | Transacciones, `SELECT ... FOR UPDATE` y `CHECK` | 4.6, 5.4 |
| RNF-17 | Docker Compose con reinicio automático de contenedores | 3.5 |
| RNF-18 | `mysqldump` diario con retención de 30 días | 3.5 |
| RNF-19 | La cuenta de base de datos de la aplicación solo puede insertar y consultar en `bitacora_actividad`; retención mínima de un año | 4.6 |
| RNF-20 | Prototipo en HTML5 y CSS3 (cumplido) | 4.2 |
| RNF-21 | MySQL 8.0 con InnoDB | 5.2 |
| RNF-22 | Carpetas por módulo en `api` y `web` | 4.1 |

## 8. Glosario y referencias

El glosario del dominio está en la sección 1.6 del SRS. Términos técnicos adicionales:

| Término | Definición |
| --- | --- |
| C4 | Modelo de cuatro niveles (contexto, contenedores, componentes y código) para describir arquitectura |
| RBAC | Control de acceso basado en roles |
| DTO | Objeto que define y valida los datos de una petición |
| ORM | Biblioteca que traduce objetos a consultas SQL |
| TLS | Protocolo que cifra la comunicación en HTTPS |
| Guard | Componente que autoriza una petición antes de ejecutarla |

Las referencias están en la sección 1.3.

## Apéndices

### A. Diagramas C4 y de secuencia

El código Mermaid de los diagramas está en las secciones 3.2 a 3.5 y 4.6. Para obtener imágenes (PNG o SVG) se pega el código en https://mermaid.live y se exporta.

### B. Esquema de base de datos

El esquema vigente es `inventory_manager_schema.sql` (MySQL 8.0, 19 tablas). El diagrama entidad-relación está en `diagrama_er.svg` y en https://dbdiagram.io/d/inventory-manager6af67ac24fa75117f67b6982. El script aún no incluye los ajustes AJ-01 a AJ-06.

### C. Especificación de la API

El contrato completo se mantiene en `openapi.yaml` (OpenAPI 3); la sección 4.3 es su resumen. NestJS puede generarlo y publicarlo con Swagger UI en el entorno de desarrollo.

### D. Decisiones que el equipo debe confirmar

| N.º | Decisión | Propuesta |
| --- | --- | --- |
| 1 | Tecnologías del backend y del cliente | Node.js con NestJS y React (AD-02, AD-04) |
| 2 | Sesiones en servidor o JWT | Sesiones en servidor (AD-06) |
| 3 | Ajustes al modelo de datos | AJ-01 a AJ-06 (sección 5.5) |
| 4 | Traslados, bitácora y eliminación de roles | Sección 5.6, puntos 2, 3 y 6 |
| 5 | Estado del producto por total o por almacén | Sección 5.6, punto 8 |
