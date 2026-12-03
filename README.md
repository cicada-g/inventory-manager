# Inventory Manager

Sistema web de gestión de inventarios multiempresa para pequeños y medianos negocios de Colombia.

**TdeA · Ingeniería de Software II**
Miguel Triviño · Diego Sanabria · Dumas Restrepo · Docente: Yan Carlo Angarita Sanguino

---

## Qué es

Una aplicación web donde un usuario puede pertenecer a **varios negocios con un rol distinto en cada uno** (multiempresa con aislamiento de datos), y en la que se controlan productos, proveedores, almacenes y existencias; se registran entradas, salidas y ajustes; y se consultan alertas y reportes.

Los datos de cada negocio están aislados: ninguna consulta devuelve ni modifica información de otro negocio (RNF-15).

## Stack

| Capa | Tecnología | Referencia |
| --- | --- | --- |
| Cliente | React + TypeScript + Vite, estilos del prototipo | SDD AD-02 |
| API | Node.js + NestJS, API REST `/api/v1` con OpenAPI 3 | SDD AD-03, AD-04 |
| Datos | MySQL 8.0 (InnoDB) + TypeORM | SDD AD-05 |
| Seguridad | bcrypt, helmet, class-validator, sesiones en servidor con cookie HttpOnly | SDD §4.4 |
| Reportes | pdfkit + ExcelJS | SDD AD-11 |
| Operación | Docker Compose + Nginx con TLS | SDD AD-10 |
| Pruebas | Jest, Supertest, Playwright, k6 | SDD AD-13 |

## Estructura

```text
inventory-manager/
├── api/          API REST (NestJS) — módulos por funcionalidad
├── web/          Aplicación web (React + TypeScript)
├── db/           Esquema SQL, semilla de datos y scripts de verificación
├── docs/         SRS, SDD, plan de trabajo, acta de decisiones, trazabilidad
├── prototipo/    Prototipo estático del Taller N.º 9 (41 pantallas, HTML5 + CSS3)
└── docker-compose.yml
```

## Arranque rápido

```bash
git clone https://github.com/TU-USUARIO/inventory-manager.git
cd inventory-manager
code .                                   # abrir en VS Code
sh scripts/preparar_entorno.sh           # base de datos + dependencias

# dos terminales:
npm run start:dev --prefix api           # terminal 1 · API en el 3000
npm run dev --prefix web                 # terminal 2 · cliente en el 5173
```

Luego abre **http://localhost:5173** y entra con `admin@elprogreso.co` /
`Inventario2026*`.

| Qué | Dónde |
| --- | --- |
| La aplicación | http://localhost:5173 |
| Documentación de la API (Swagger) | http://localhost:3000/api/docs |
| Estado del servicio | http://localhost:3000/api/v1/health |

En VS Code: `Ctrl+Shift+P` → **Tasks: Run Task** → «API · desarrollo» y
«Cliente · desarrollo». Con `F5` depuras la API o el cliente.

**La guía completa está en [docs/guia_desarrollo.md](docs/guia_desarrollo.md)**:
cómo abrirlo en VS Code, cómo depurar, cómo ver la base de datos y **cómo
publicarlo en GitHub** para entregarlo.


### Instalación paso a paso

```bash
# 1. Base de datos: usuario, esquema y datos de prueba
sh db/scripts/preparar_base_pruebas.sh

# 2. API
cd api && npm install && npm run start:dev

# 3. Aplicación web
cd web && npm install && npm run dev
```

El script `db/scripts/preparar_base_pruebas.sh` es idempotente: crea el usuario
`inventory_app`, la base `inventory_manager_test`, carga el esquema de 21 tablas y
la semilla, y ejecuta las 25 verificaciones de integridad.

Para cargar solo la base de desarrollo:

```bash
mysql -u root -p -e "CREATE DATABASE inventory_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p inventory_manager < db/inventory_manager_schema.sql
mysql -u root -p inventory_manager < db/seed.sql
mysql -u root -p --default-character-set=utf8mb4 inventory_manager < db/scripts/verificar_datos.sql
```

Variables de entorno: copia `.env.example` a `.env` y ajústalo. **`.env` nunca se versiona.**

## Datos de prueba

3 negocios (tienda, supermercado, veterinaria) · 16 usuarios con los 5 roles · 500 productos · 2.212 movimientos de 6 meses · 709 existencias · 120 alertas.

| Usuario | Correo | Rol | Negocio |
| --- | --- | --- | --- |
| Carlos Pérez | admin@elprogreso.co | Administrador | Comercializadora El Progreso |
| Marta Rojas | encargado@elprogreso.co | Encargado de inventario | Comercializadora El Progreso |
| Pedro Ruiz | operador@elprogreso.co | Operador | Comercializadora El Progreso |
| Juan Díaz | vendedor@elprogreso.co | Vendedor / Cajero | Comercializadora El Progreso |
| Ana Salcedo | auditor@elprogreso.co | Auditor / Consulta | Comercializadora El Progreso |
| Andrés Molina | andres@multinegocio.co | Administrador en 1, Auditor en 2 y 3 | los tres |

Contraseña de todos: `Inventario2026*`

> `andres@multinegocio.co` existe para demostrar RN-04: el mismo usuario con un rol distinto en cada negocio.

Todos los datos son **ficticios** (protección de datos personales, Ley 1581 de 2012).

## API

Base `/api/v1`, JSON UTF-8, fechas `AAAA-MM-DD`. La cookie de sesión es `HttpOnly`;
el negocio activo viaja en la sesión, nunca en la URL (RN-03).

| Método | Ruta | Qué hace | Permiso |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Inicia sesión y fija la cookie | público |
| `POST` | `/auth/logout` | Cierra la sesión | sesión |
| `GET` | `/auth/me` | Perfil, rol y negocio activo | sesión |
| `GET` | `/auth/negocios` | Negocios del usuario con su tipo y rol | sesión |
| `POST` | `/auth/negocio-activo` | Cambia de negocio sin cerrar sesión | sesión |
| `POST` | `/auth/recuperar` | Solicita el enlace de recuperación | público |
| `POST` | `/auth/restablecer` | Restablece la contraseña con el token | público |
| `GET` | `/negocio` | Datos del negocio activo | sesión |
| `PUT` | `/negocio` | Edita los datos del negocio | `CONFIGURACION:EDITAR` |
| `GET` | `/categorias` · `/proveedores` · `/almacenes` | Listado con búsqueda, filtro y paginación | `…:CONSULTAR` |
| `POST` `PUT` `PATCH` | `/categorias` · `/proveedores` · `/almacenes` | Alta, edición y desactivación | `…:CREAR` `…:EDITAR` `…:ELIMINAR` |
| `GET` | `/productos` | Listado con estado **calculado** y filtros | `PRODUCTOS:CONSULTAR` |
| `POST` `PUT` `PATCH` | `/productos` | Alta, edición y desactivación (RN-12, RN-05) | `PRODUCTOS:CREAR` `…:EDITAR` `…:ELIMINAR` |
| `GET` | `/existencias` | Existencias por producto y almacén | `INVENTARIO:CONSULTAR` |
| `GET` | `/existencias/productos/:id` | Disponibilidad de un producto por almacén | `INVENTARIO:CONSULTAR` |
| `POST` | `/movimientos/entradas` | Entrada de mercancía (RF-33) | `ENTRADAS:CREAR` |
| `POST` | `/movimientos/salidas` | Salida de mercancía (RF-34) | `SALIDAS:CREAR` |
| `POST` | `/movimientos/ajustes` | Ajuste de inventario (RF-32) | `AJUSTES:CREAR` |
| `POST` | `/movimientos/:id/anular` | Anulación con movimiento contrario (RN-06) | `MOVIMIENTOS:EDITAR` |
| `GET` | `/movimientos` · `/movimientos/:id` | Historial con filtros y detalle | `MOVIMIENTOS:CONSULTAR` |
| `GET` | `/dashboard` | Indicadores, gráfica de 6 meses, últimos movimientos y actividad | `DASHBOARD:CONSULTAR` |
| `GET` | `/notificaciones` | Alertas del negocio con el contador de no leídas | `DASHBOARD:CONSULTAR` |
| `PATCH` | `/notificaciones/:id/leida` | Marca una alerta como leída (solo para ese usuario) | `DASHBOARD:CONSULTAR` |
| `GET` | `/reportes/inventario` · `/stock-bajo` · `/movimientos` · `/entradas-salidas` | Reportes filtrados (RF-47 a RF-50) | `REPORTES:CONSULTAR` |
| `GET` | `/reportes/exportar` | Exporta a PDF o XLSX (se genera en el servidor) | `REPORTES:EXPORTAR` |
| `GET` | `/usuarios` · `/usuarios/:id` | Usuarios del negocio con su rol y estado | `USUARIOS:CONSULTAR` |
| `POST` `PUT` `PATCH` | `/usuarios` | Alta, edición y desactivación (RN-09) | `USUARIOS:CREAR` `…:EDITAR` `…:ELIMINAR` |
| `GET` | `/roles` · `/roles/:id` · `/roles/:id/permisos` | Roles del negocio y su matriz de permisos | `ROLES:CONSULTAR` |
| `POST` `PUT` `DELETE` | `/roles` · `/roles/:id/permisos` | Rol personalizado y matriz de permisos (RF-44 a RF-46) | `ROLES:CREAR` `…:EDITAR` `…:ELIMINAR` |
| `GET` | `/bitacora` | Bitácora de auditoría (solo lectura, RNF-19) | `AUDITORIA:CONSULTAR` |
| `GET` | `/health` | Estado del servicio y de la base de datos | público |

Documentación interactiva: `http://localhost:3000/api/docs`.

### Errores

Todas las respuestas de error usan el mismo formato (`SDD §4.3`):

```json
{ "codigo": "SIN_PERMISOS", "mensaje": "...", "campos": [{ "campo": "...", "detalle": "..." }] }
```

| HTTP | Código | Cuándo |
| --- | --- | --- |
| 400 | `VALIDACION` | Formato inválido en un campo |
| 401 | `CREDENCIALES_INVALIDAS` · `SESION_INVALIDA` · `SESION_EXPIRADA` | Credenciales o sesión |
| 403 | `SIN_PERMISOS` · `CUENTA_INACTIVA` · `SIN_NEGOCIO_ACTIVO` | Permisos o cuenta |
| 404 | `NO_ENCONTRADO` | No existe **o pertenece a otro negocio** |
| 409 | `CONFLICTO` | SKU duplicado, referencia en uso |
| 422 | `REGLA_NEGOCIO` | Regla de negocio incumplida |
| 423 | `CUENTA_BLOQUEADA` | 5 intentos fallidos (RNF-13) |
| 429 | `DEMASIADAS_SOLICITUDES` | Límite por IP en login y recuperación |

### Pruebas

```bash
sh db/scripts/preparar_base_pruebas.sh   # base de pruebas + verificación
cd api && npm run test:e2e                 # 61 pruebas de extremo a extremo
```

Las pruebas corren contra MySQL real, no contra simuladores: login, bloqueo de
cuenta, expiración de sesión, permisos verificados en el servidor, bitácora y
aislamiento entre negocios.

## Interfaz web

React + TypeScript + Vite. Reutiliza **el CSS del prototipo tal cual** (`variables.css`, `main.css`, `responsive.css`), así que la aplicación real se ve como la maqueta.

```bash
cd web && npm install && npm run dev        # desarrollo, con proxy a la API
cd web && npm run build                      # compila a web/dist
```

**33 rutas** verificadas con un navegador real (Chromium): todas renderizan con datos, sin errores de consola y sin desborde horizontal a 360 px.

```bash
node web/scripts/recorrer_rutas.mjs http://localhost:4173   # recorrido + capturas
```

Las capturas quedan en `web/capturas/`. El script inicia sesión, recorre cada ruta y comprueba que haya filas, campos o datos: es la prueba automática de que la interfaz está viva.

Componentes reutilizables: `AppShell`, `DataTable`, `FormField`, `Modal`, `StatusBadge`, `DatePicker`, `KpiCard`, `BarChart`, `EmptyState`, `PageState` y los dos genéricos de catálogo (`ListadoCatalogo`, `FormularioCatalogo`) que evitan repetir 15 pantallas casi idénticas.

> **El `DatePicker` no usa `input type="date"`.** El prototipo lo usaba y por eso mostraba el formato del navegador (11/11/2026), que es el punto 5 de los puntos abiertos del SRS. El componente propio valida y muestra siempre `AAAA-MM-DD` (RNF-04).

## Pruebas de carga

Conjunto de datos aparte con el peor caso de los requisitos no funcionales: **50 negocios con 10.000 productos cada uno** (500.000 productos) y 100 usuarios concurrentes.

```bash
python3 db/scripts/generar_dataset_rendimiento.py     # crea inventory_manager_perf

# la API debe apuntar a esa base
DB_NAME=inventory_manager_perf npm run start:prod

k6 run -e BASE=http://127.0.0.1:3000/api/v1 api/test/carga/k6-inventario.js
```

| Escenario | Requisito | Umbral |
| --- | --- | --- |
| Listados paginados sobre 10.000 productos | RNF-08 | p95 < 3.000 ms |
| Entradas y ajustes | RNF-09 | p95 < 2.000 ms |
| 100 usuarios concurrentes en 50 negocios | RNF-10 | p95 < 3.000 ms y menos del 1 % de errores |

Los resultados están en `api/test/carga/resultados/` y en `docs/informe_pruebas_carga.md`.

## Despliegue

```bash
cp .env.example .env          # cambiar contraseñas y SESSION_SECRET
docker compose up -d --build
```

| Servicio | Qué es |
| --- | --- |
| `db` | MySQL 8.0 con InnoDB |
| `api` | API NestJS, imagen de dos etapas, corre como usuario sin privilegios |
| `web` | interfaz React compilada y servida por Nginx |
| `nginx` | termina TLS y reparte el tráfico |
| `backup` | respaldo diario con rotación de 30 días |

Para probar un respaldo (imprescindible: un respaldo sin restaurar no es un respaldo): `sh scripts/restaurar.sh`.

## Manuales

| Manual | Para quién |
| --- | --- |
| [guia_desarrollo.md](docs/guia_desarrollo.md) | **cómo ejecutarlo, verlo en VS Code y publicarlo en GitHub** |
| [instalación.md](docs/manuales/instalacion.md) | quien instala el sistema |
| [usuario.md](docs/manuales/usuario.md) | quien usa el sistema a diario |
| [operacion.md](docs/manuales/operacion.md) | quien queda a cargo del servidor |

## Documentación

| Documento | Para qué |
| --- | --- |
| [docs/SRS-v1.0.md](docs/SRS-v1.0.md) | Qué debe hacer el sistema (55 RF, 22 RNF, 37 HU, 14 RN) |
| [docs/SDD-v0.9.md](docs/SDD-v0.9.md) | Cómo se construye (arquitectura, datos, seguridad) |
| [docs/plan_trabajo.md](docs/plan_trabajo.md) | Roadmap por fases, reparto del equipo, riesgos |
| [docs/acta_decisiones.md](docs/acta_decisiones.md) | Los 13 puntos por cerrar, con la recomendación de cada uno |
| [docs/catalogo_val_ex.md](docs/catalogo_val_ex.md) | Validaciones y excepciones disponibles, y las que faltan |
| [docs/matriz_trazabilidad.csv](docs/matriz_trazabilidad.csv) | RF ↔ HU ↔ endpoint ↔ tablas ↔ caso de prueba |

## Estado

| Componente | Estado |
| --- | --- |
| Prototipo de interfaces (41 pantallas) | Hecho — 0 enlaces rotos |
| Modelo de datos | **Hecho** — 21 tablas, validado, 25/25 verificaciones de integridad en OK |
| Datos de prueba | **Hecho** — 3 negocios, 6 meses de historial verificado |
| API REST | **Fase 2 hecha** — autenticación, sesiones, permisos, bitácora y aislamiento |
| Interfaz web React | **Fase 5 hecha** — 33 rutas verificadas con navegador real |
| Módulos de catálogo y movimientos | **Fase 3 hecha** — productos, categorías, proveedores, almacenes, existencias, entradas, salidas, ajustes y anulación |
| Dashboard, reportes, exportación, usuarios y roles | **Fase 4 hecha** — con PDF y XLSX generados en el servidor |
| Aplicación web React | Pendiente (Fase 5) |
| Pruebas | **61/61 de extremo a extremo en verde** contra MySQL real |
| Carga (RNF-08 a RNF-10) | **Hecha** — k6 con 50 negocios y 500.000 productos |
| Plan de pruebas y trazabilidad | **Hecho** — 37/37 historias con caso automatizado |
| Despliegue y manuales | **Hecho** — Docker, Nginx, respaldo, restauración y tres manuales |

## Alcance de la entrega

**Escenario A — Núcleo sólido**: autenticación multiempresa, catálogo, existencias, ajustes, movimientos, dashboard, bitácora, aislamiento por negocio y pruebas de los flujos críticos. Reportes con exportación como Plus.

## Licencia

Trabajo académico. Technological de Antioquia Institution Universitaria.
