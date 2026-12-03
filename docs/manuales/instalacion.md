# Manual de instalación

**Inventory Manager** · TdeA · Ingeniería de Software II · 02/12/2026

Instala el sistema completo en una máquina con Linux (probado en Debian 12).

---

## 1. Requisitos

| Componente | Versión | Nota |
| --- | --- | --- |
| Node.js | 22 o superior | `node -v` |
| MySQL | 8.0 | InnoDB, utf8mb4 |
| Docker | 24 o superior | Opcional: despliegue en contenedores |
| k6 | 0.54 o superior | Solo para las pruebas de carga |

## 2. Instalación sin Docker

### 2.1 Base de datos

```bash
mysql -u root -p << 'SQL'
CREATE DATABASE IF NOT EXISTS inventory_manager
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'inventory_app'@'%' IDENTIFIED BY 'CambiarEstaClave';
GRANT ALL PRIVILEGES ON inventory_manager.* TO 'inventory_app'@'%';
FLUSH PRIVILEGES;
SQL

mysql -u root -p inventory_manager < db/inventory_manager_schema.sql
mysql -u root -p inventory_manager < db/seed.sql
```

> El script del esquema **no** crea la base: se usa la que se indique al ejecutarlo. Así el mismo esquema sirve para desarrollo, pruebas y producción.

### 2.2 Configuración

```bash
cp .env.example .env
```

| Variable | Valor | Por qué |
| --- | --- | --- |
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | los de arriba | conexión |
| `SESSION_SECRET` | 64 caracteres aleatorios | firma de la sesión |
| `COOKIE_SECURE` | `true` en producción | la cookie solo por HTTPS |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` | los del servidor de correo | recuperación de contraseña |

Generar un `SESSION_SECRET`:

```bash
openssl rand -base64 48
```

> La API **no arranca** si falta una variable obligatoria o si `SESSION_SECRET` tiene menos de 32 caracteres: es preferible fallar al inicio que fallar en producción a las tres de la mañana.

### 2.3 API

```bash
cd api
npm ci
npm run build
npm run start:prod
```

Comprobar:

```bash
curl http://localhost:3000/api/v1/health
```

La documentación interactiva de la API está en `/api/docs`.

### 2.4 Interfaz web

```bash
cd web
npm ci
npm run build     # los archivos quedan en web/dist
npm run dev       # desarrollo, con recarga en caliente
```

### 2.5 Enrutar el tráfico

Para probar en la red local, Nginx en el host:

```nginx
server {
    listen 80;
    server_name inventario.local;

    location /api/ {
        proxy_pass http://127.0.0.1:3000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:5173;
    }
}
```

> Detrás de un proxy hay que activar *trust proxy* en la API, para que el límite por IP use la IP real del cliente y no la del proxy. La configuración de este repositorio ya lo hace.

## 3. Instalación con Docker

```bash
cp .env.example .env       # ajustar las contraseñas
docker compose up -d --build
docker compose ps
```

Servicios: `db` (MySQL 8.0), `api`, `web`, `nginx` y `backup` (respaldo diario).

Para el certificado TLS, generar uno autofirmado para la demostración:

```bash
mkdir -p nginx/certs
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/certs/server.key -out nginx/certs/server.crt \
  -subj "/CN=localhost"
```

En producción, usar Let's Encrypt con el cliente `certbot`.

## 4. Datos de prueba

| Usuario | Correo | Contraseña | Rol |
| --- | --- | --- | --- |
| Carlos Pérez | admin@elprogreso.co | `Inventario2026*` | Administrador |
| Marta Rojas | encargado@elprogreso.co | `Inventario2026*` | Encargado de inventario |
| Pedro Ruiz | operador@elprogreso.co | `Inventario2026*` | Operador |
| Juan Díaz | vendedor@elprogreso.co | `Inventario2026*` | Vendedor / Cajero |
| Ana Salcedo | auditor@elprogreso.co | `Inventario2026*` | Auditor / Consulta |
| Andrés Molina | andres@multinegocio.co | `Inventario2026*` | Administrador en 1, Auditor en 2 y 3 |

Tres negocios con 500 productos y seis meses de movimientos.

> **Antes de una demostración real, cambiar todas las contraseñas.** Los datos son ficticios, pero las credenciales son públicas.

## 5. Problemas frecuentes

| Síntoma | Causa habitual | Solución |
| --- | --- | --- |
| `Configuracion invalida` al arrancar | falta una variable del `.env` | el mensaje lista exactamente cuáles |
| `Access denied for user` | usuario o contraseña de MySQL | comprobar `DB_USER` y `DB_PASSWORD` |
| `DriverPackageNotInstalledError` | falta `mysql2` | `npm ci` en la carpeta `api` |
| La sesión expira enseguida | `SESSION_SECRET` cambiado | reiniciar y volver a iniciar sesión |
| El correo de recuperación no llega | SMTP mal configurado | en desarrollo, el enlace sale en la consola de la API |
