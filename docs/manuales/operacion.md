# Manual de operación

**Inventory Manager** · TdeA · Ingeniería de Software II · 02/12/2026

Para quien quede a cargo del sistema instalado: respaldos, restauración, salud del servicio y resolución de problemas.

---

## 1. Los respaldos

**Qué se guarda:** la base de datos completa (datos, usuarios, movimientos, bitácora). Las imágenes de los productos quedan en el volumen de datos y deben respaldarse aparte si se usan.

**Cada cuánto:** a diario (requisito RNF-18). La retención mínima es de 30 días.

El servicio `backup` del `docker-compose.yml` ejecuta un `mysqldump` diario con rotación:

```bash
docker compose logs backup | tail -20
docker compose exec backup ls -lh /backups
```

Sin Docker:

```bash
sh scripts/backup.sh
```

## 2. La restauración (tan importante como el respaldo)

> Un respaldo que nunca se ha restaurado no es un respaldo. Esta prueba debe hacerse **cada mes**, no el día que se necesite.

```bash
# restaurar el respaldo más reciente en una base aparte y comprobarlo
sh scripts/restaurar.sh

# o un archivo concreto
sh scripts/restaurar.sh backups/inventory_manager_20261201_020000.sql.gz
```

El script deja el resultado en `inventory_manager_restore` y muestra cuántas filas tiene. **No** toca la base de producción.

Para restaurar sobre la base real:

```bash
mysql -u root -p -e "DROP DATABASE inventory_manager; CREATE DATABASE inventory_manager CHARACTER SET utf8mb4;"
gunzip -c respaldo.sql.gz | mysql -u root --default-character-set=utf8mb4 inventory_manager
```

## 3. Salud del servicio

| Comprobación | Cómo | Qué significa |
| --- | --- | --- |
| La API responde | `curl http://localhost:3000/api/v1/health` | estado ok |
| La base responde | `mysqladmin ping` | mysqld is alive |
| La interfaz carga | abrir la dirección del sistema | el tablero con los indicadores |
| La cola de correos | `docker compose logs api` | sin errores de SMTP |

El health check de Docker usa el mismo endpoint: si la API no responde en 30 segundos, Docker la reinicia.

## 4. Registro de la bitácora

Toda operación que modifica datos queda registrada: quién, qué, cuándo y desde dónde. Se consulta en la pantalla de bitácora o en la base:

```bash
mysql -u inventory_app -p inventory_manager \
  -e "SELECT creado_en, usuario_email, accion, entidad, descripcion
      FROM bitacora_actividad ORDER BY id DESC LIMIT 20;"
```

La bitácora **no se puede modificar ni borrar desde la aplicación** (RNF-19).

## 5. Tareas programadas del servidor

| Tarea | Qué hace |
| --- | --- |
| `@nestjs/schedule` | resumen semanal por correo (si el negocio lo activó) |
| Limpieza de enlaces vencidos | borra los tokens de recuperación usados o caducados |
| `backup` (Docker) | respaldo diario con rotación de 30 días |

## 6. Problemas frecuentes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| La API no arranca | falta una variable del `.env` | el mensaje lista cuáles |
| Error de conexión a MySQL | MySQL caído o credenciales | revisar el estado y las variables `DB_*` |
| Cookie bloqueada en el navegador | HTTPS con `COOKIE_SECURE=true` sin certificado | instalar el certificado o usar `false` solo en desarrollo |
| Los correos no llegan | SMTP mal configurado o puerto 25 bloqueado | probar con otro proveedor |
| La pantalla va lenta | falta un índice o la base está en un disco lento | `ANALYZE TABLE producto, existencia;` |
| Un usuario no puede entrar | cuenta inactiva o bloqueada | 5 intentos fallidos bloquean 15 minutos |
| El tablero sale vacío | no se cargó la semilla | `mysql -u root -p inventory_manager < db/seed.sql` |

## 7. Verificación periódica

Una vez al mes, con el sistema en producción:

```bash
# 1. integridad de los datos
mysql -u root -p --default-character-set=utf8mb4 inventory_manager \
  < db/scripts/verificar_datos.sql | grep -E 'OK|FALLA'

# 2. restauracion de un respaldo en una base aparte
sh scripts/restaurar.sh

# 3. pruebas de extremo a extremo contra una base de pruebas
sh db/scripts/preparar_base_pruebas.sh
cd api && npm run test:e2e
```

Las tres deben salir limpias. Si alguna falla, hay que revisarlo **antes** de que ocurra en producción.
