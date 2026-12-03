# Guía de desarrollo

**Inventory Manager** · TdeA · Ingeniería de Software II · 03/12/2026

Cómo ejecutar el proyecto, cómo verlo desde VS Code y cómo publicarlo en GitHub
para entregarlo.

---

## 1. Requisitos

| Herramienta | Versión | Para qué |
| --- | --- | --- |
| Node.js | 22 o superior | la API y el cliente |
| MySQL | 8.0 | la base de datos |
| VS Code | cualquiera | el editor (recomendado) |
| Docker | 24 o superior | opcional: todo en contenedores |

---

## 2. Abrir el proyecto en VS Code

```bash
git clone https://github.com/TU-USUARIO/inventory-manager.git
cd inventory-manager
code .          # abre la carpeta completa
```

**Abre la carpeta raíz**, no la carpeta `api` ni la `web`: el proyecto es un
monorepo con las dos partes dentro, y las tareas de VS Code asumen esa
estructura.

Al abrir la carpeta, VS Code ofrece instalar las extensiones recomendadas
(icono de la izquierda). **Acepta**: la extensión de Docker, la de MySQL y la
de Playwright son las que aportan algo.

### Qué hay dentro

```text
inventory-manager/
├── api/          API REST (NestJS + TypeORM + MySQL)
├── web/          Interfaz (React + TypeScript + Vite)
├── db/           Esquema SQL, semilla y scripts de base de datos
├── docs/         SRS, SDD, plan de pruebas, manuales, informe de carga
├── prototipo/    Las 41 pantallas estáticas del Taller N.º 9
├── scripts/      Respaldo, restauración y preparación del entorno
├── .vscode/      Tareas y configuraciones de depuración
└── docker-compose.yml
```

---

## 3. Preparar el entorno (un solo comando)

```bash
sh scripts/preparar_entorno.sh
```

El script comprueba las herramientas, crea la base `inventory_manager` y el
usuario `inventory_app`, carga el esquema de 21 tablas y los datos de prueba,
crea el `.env` a partir de `.env.example` e instala las dependencias de la API
y del cliente.

---

## 4. Ejecutar el proyecto

### 4.1 Con dos terminales (lo habitual en desarrollo)

```bash
# Terminal 1: la API
npm run start:dev --prefix api

# Terminal 2: el cliente
npm run dev --prefix web
```

### 4.2 Con las tareas de VS Code

`Ctrl+Shift+P` → **Tasks: Run Task** →

| Tarea | Qué hace |
| --- | --- |
| «Base de datos · crear y cargar» | recrea la base de pruebas |
| «API · desarrollo (watch)» | arranca la API con recarga |
| «Cliente · desarrollo (Vite)» | arranca el cliente |
| «Pruebas · extremo a extremo» | las 61 pruebas |
| «Datos · verificar integridad» | las 25 comprobaciones |
| «Interfaz · recorrer rutas con Chromium» | recorre las 33 rutas |

### 4.3 Con Docker (todo junto)

```bash
cp .env.example .env
docker compose up -d --build
```

---

## 5. Dónde verlo

| Qué | Dirección |
| --- | --- |
| **La aplicación** | http://localhost:5173 |
| La API | http://localhost:3000/api/v1 |
| Documentación interactiva (Swagger) | http://localhost:3000/api/docs |
| Estado del servicio | http://localhost:3000/api/v1/health |
| Con Docker | http://localhost (por Nginx) |

**Credenciales de la demo** (están en el README):

| Correo | Contraseña | Rol |
| --- | --- | --- |
| admin@elprogreso.co | `Inventario2026*` | Administrador |
| vendedor@elprogreso.co | `Inventario2026*` | Vendedor (ve menos cosas) |

Entra con el administrador para verlo todo; entra con el vendedor para
comprobar que el menú y los botones cambian según el rol.

---

## 6. Depurar en VS Code

`F5` abre el panel de depuración. Configuraciones incluidas:

| Configuración | Qué hace |
| --- | --- |
| **API · depurar (TypeScript, watch)** | depura la API con puntos de interrupción en el código TypeScript |
| **API · depurar (dist)** | depura la versión compilada |
| **Cliente · depurar (Chrome)** | abre el navegador con el cliente conectado al depurador |
| **Pruebas · depurar (Jest)** | ejecuta las pruebas pudiendo parar en un `it` |
| **API + Cliente** | arranca los dos a la vez con F5 |

Para depurar un `throw` en el servicio de movimientos: pon un punto de
interrupción en `api/src/modules/movimientos/movimientos.service.ts` y pulsa F5.

### Ver la base de datos desde VS Code

Instala la extensión **MySQL** (ya está en las recomendadas):

1. `Ctrl+Shift+P` → «MySQL: Add New Connection».
2. Host `127.0.0.1`, usuario `root`, sin clave, base `inventory_manager`.
3. Abre el explorador de la izquierda y expande las 21 tablas.

---

## 7. Ejecutar las pruebas

```bash
# 61 pruebas de extremo a extremo (necesitan la base de pruebas)
sh db/scripts/preparar_base_pruebas.sh
npm run test:e2e --prefix api

# 25 comprobaciones de integridad de los datos
sh db/scripts/verificar.sh

# 33 rutas de la interfaz con Chromium
sh web/scripts/recorrer_rutas.sh

# carga: 50 negocios con 10.000 productos cada uno
python3 db/scripts/generar_dataset_rendimiento.py
k6 run -e BASE=http://127.0.0.1:3000/api/v1 api/test/carga/k6-inventario.js
```

---

## 8. Publicar en GitHub

### 8.1 Antes de publicar: tres comprobaciones

```bash
# 1. que no se vaya a subir ningun secreto
git ls-files | grep -E '\.env$|\.pem$|\.key$' || echo 'sin secretos: correcto'

# 2. que el arbol este limpio
git status

# 3. que las pruebas sigan en verde
npm run test:e2e --prefix api
```

> El `.env` **nunca** se versiona (está en `.gitignore`), pero el `README`
> publica las contraseñas de la demo. Si el repositorio va a ser público,
> cambia esas contraseñas antes de la entrega o añade una nota de que son
> datos de prueba.

### 8.2 Crear el repositorio en GitHub

1. Entra en https://github.com/new desde el navegador.
2. **Nombre:** `inventory-manager` (o el que prefieras).
3. **Visibilidad:** lo que tu equipo decida. Si va a ser público, ten en cuenta
   lo del punto anterior.
4. **No marques** «Add a README», «.gitignore» ni «License»: el repositorio ya
   tiene su historial y su `.gitignore`.
5. Pulsa **Create repository**.

### 8.3 Subir el código desde la terminal

```bash
cd inventory-manager

# 1. tu identidad en los commits (si no lo has hecho ya)
git config user.name  "Miguel Triviño"
git config user.email "tu-correo-real@ejemplo.com"

# 2. conectar con el repositorio remoto (usa TU usuario)
git remote add origin https://github.com/TU-USUARIO/inventory-manager.git

# 3. subir las dos ramas
git push -u origin main
git push origin develop

# 4. comprobar
git remote -v
```

Si `git remote add` dice que el remoto ya existe:

```bash
git remote set-url origin https://github.com/TU-USUARIO/inventory-manager.git
```

### 8.4 Cambiar el autor de los commits anteriores

Los commits que ya estaban tienen como autor «Equipo Inventory Manager». Si
quieres que aparezcan con tu nombre:

```bash
git rebase --root --exec 'git commit --amend --no-edit --reset-author'
git push -u origin main --force
```

Eso reescribe el historial, así que **hazlo antes de que el profesor tenga el
enlace**, y avisa al equipo.

### 8.5 ¿Subir `main` o `develop`?

| Rama | Para qué |
| --- | --- |
| `main` | la versión que se entrega |
| `develop` | el trabajo en curso |

Sube las dos. Si el profesor quiere ver solo la entrega, que abra `main`.

---

## 9. Qué revisar antes de entregar

| | |
| --- | --- |
| El `README` explica cómo arrancarlo y qué hay en cada carpeta | |
| Las 6 fases están documentadas en `docs/plan_trabajo.md` | |
| Las 61 pruebas y las 25 comprobaciones de datos están en verde | |
| La trazabilidad RF ↔ HU ↔ diseño ↔ prueba está en `docs/matriz_trazabilidad.csv` | |
| Los tres manuales están en `docs/manuales/` | |
| El informe de carga con las cifras reales está en `docs/informe_pruebas_carga.md` | |
| La verificación de los 6 criterios del SRS está en `docs/verificacion_criterios.md` | |
| No hay secretos en el repositorio | |

---

## 10. Problemas frecuentes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| «Configuracion invalida» al arrancar la API | falta una variable del `.env` | `sh scripts/preparar_entorno.sh` lo crea; el mensaje dice cuál falta |
| `ECONNREFUSED 127.0.0.1:3306` | MySQL no está arrancado | `service mysql start` |
| La interfaz carga pero da error 401 | la API no está o venció la sesión | arranca la API; al vencer, vuelve a iniciar sesión |
| «Access denied for user» | credenciales de MySQL | revisa `DB_USER` y `DB_PASSWORD` del `.env` |
| El puerto 3000 está ocupado | otra instancia de la API | `lsof -i :3000` y termina el proceso |
| Cambia una línea y no se refleja | el cliente está en modo producción | en desarrollo usa `npm run dev --prefix web` |
