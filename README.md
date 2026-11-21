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
# 1. Base de datos con el esquema y los datos de prueba
docker compose up -d db
mysql -u root -p < db/inventory_manager_schema.sql
mysql -u root -p < db/seed.sql

# 2. Verificar la integridad de los datos
mysql -u root -p --default-character-set=utf8mb4 -D inventory_manager < db/scripts/verificar_datos.sql

# 3. API y aplicación web
docker compose up -d
```

Sin Docker, con MySQL local:

```bash
mysql -u root -p < db/inventory_manager_schema.sql
mysql -u root -p < db/seed.sql
cd api && npm install && npm run start:dev
cd web  && npm install && npm run dev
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
| Modelo de datos | **Hecho** — 21 tablas, validado, 15/15 verificaciones de integridad en OK |
| Datos de prueba | **Hecho** — 3 negocios, 6 meses de historial verificado |
| API REST | Pendiente |
| Aplicación web React | Pendiente |
| Pruebas | Pendiente |
| Despliegue y manuales | Pendiente |

## Alcance de la entrega

**Escenario A — Núcleo sólido**: autenticación multiempresa, catálogo, existencias, ajustes, movimientos, dashboard, bitácora, aislamiento por negocio y pruebas de los flujos críticos. Reportes con exportación como Plus.

## Licencia

Trabajo académico. Technological de Antioquia Institution Universitaria.
