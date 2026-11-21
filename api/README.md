# API REST — Inventory Manager

NestJS + TypeORM + MySQL 8.0. Versión base `/api/v1`, JSON UTF-8, fechas `AAAA-MM-DD`.

## Módulos

| Código | Módulo | RF |
| --- | --- | --- |
| M-01 | Autenticación y sesión | RF-01 a RF-07 |
| M-02 | Dashboard y notificaciones | RF-08 a RF-11 |
| M-03 | Productos | RF-12 a RF-17 |
| M-04 | Categorías | RF-18 a RF-21 |
| M-05 | Proveedores | RF-22 a RF-25 |
| M-06 | Almacenes | RF-26 a RF-29 |
| M-07 | Inventario | RF-30 a RF-32 |
| M-08 | Movimientos | RF-33 a RF-38 |
| M-09 | Usuarios | RF-39 a RF-42 |
| M-10 | Roles y permisos | RF-43 a RF-46 |
| M-11 | Reportes | RF-47 a RF-51 |
| M-12 | Configuración y perfil | RF-52 a RF-54 |
| M-13 | Auditoría | RF-55 |
| T-01 | Guards de sesión, negocio y permisos | RF-07, RNF-14, RNF-15 |
| T-02 | Validación y errores (códigos 400, 401, 403, 404, 409, 422, 423, 429, 500) | VAL y EX de las HU |

## Reglas que no se pueden romper

1. **Todo endpoint filtra por `negocio_id` de la sesión** (RNF-15). Un recurso de otro negocio responde 404, no 403.
2. **Los permisos se verifican en el servidor**, no solo ocultando opciones en la interfaz (RNF-14).
3. **Toda operación que toca existencias va en una transacción** con `SELECT ... FOR UPDATE` (RNF-16, RN-07).
4. **El orden de bloqueos es fijo**: primero el negocio (para el consecutivo), después las existencias ordenadas por id. Evita interbloqueos.
5. **Los movimientos no se editan ni se borran.** Solo se anulan con un movimiento contrario (RN-06).
6. **El estado del producto se calcula, no se almacena** (AD-09): Agotado si el total es 0, Stock bajo si es ≤ al mínimo, Disponible en los demás casos.
7. **La bitácora se escribe en un interceptor global**, no a mano en cada servicio (AD-12).

## Convenciones

- Errores: `{ "codigo", "mensaje", "campos": [{ "campo", "detalle" }] }` (SDD §4.3).
- Listados: `?page=1&size=10`, filtros por parámetro, `sort=campo,asc`.
- Cambios de estado: `PATCH /{recurso}/{id}/estado`.
- Contraseñas: bcrypt (coste 12). Nunca se devuelven ni se registran.
