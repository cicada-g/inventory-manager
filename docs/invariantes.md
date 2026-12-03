# Invariantes del sistema · contrato entre la base de datos y la capa de servicio

**Inventory Manager** · TdeA · Ingeniería de Software II · 21/11/2026

Este documento recoge lo que la revisión de cimientos encontró y que la base de
datos **no puede garantizar sola**. Son reglas que la capa de servicio (y en
particular la capa de repositorios) debe cumplir, y que `db/scripts/verificar_datos.sql`
comprueba sobre los datos.

---

## 1. Por qué existen estos invariantes

Una llave foránea garantiza que **un id existe**. No garantiza que el registro al
que apunta pertenezca al **mismo negocio** que la operación. Con 21 tablas y
decenas de referencias cruzadas, esa diferencia es exactamente donde se cuela una
fuga de datos entre empresas (RNF-15).

Por eso el aislamiento se defiende en tres capas:

| Capa | Qué garantiza | Dónde está |
| --- | --- | --- |
| Esquema | Las unicidades y los `CHECK` que el motor puede expresar | `db/inventory_manager_schema.sql` |
| Datos | Que los datos cargados no violan ninguna regla | `db/scripts/verificar_datos.sql` |
| Servicio | Que **ninguna operación** puede crear un dato que viole una regla | `api/src/` |

---

## 2. Invariantes que el DDL no puede expresar

Por qué no están como `CHECK`: MySQL no permite `IS NOT NULL` sobre una columna
dentro de un `CHECK`, ni funciones no deterministas como `CURRENT_DATE`. Declarar
una restricción que el motor rechaza es peor que no declararla, porque se pierde
el tiempo de todos en descubrirlo tarde. Se validan en el servicio y se comprueban
en el verificador.

| # | Invariante | Requisito | Cómo lo garantiza el servicio | Verificador |
| --- | --- | --- | --- | --- |
| I-01 | Una `ENTRADA` siempre tiene proveedor; una `SALIDA` o un `AJUSTE` nunca | RF-33 | El servicio de movimientos exige `proveedorId` según el tipo | Check 20 |
| I-02 | Ninguna fecha de movimiento es futura | RN-13 | El DTO valida `fecha <= hoy` | Check 23 |
| I-03 | Un `AJUSTE` guarda la existencia previa | RD-07 | El servicio lee y escribe `cantidad_anterior` | Check 22 |
| I-04 | El rol del usuario es del mismo negocio o predeterminado | RN-04 | `PermissionsService` filtra en el `WHERE` | Check 16 |
| I-05 | El almacén del detalle es del mismo negocio que el producto | RNF-15 | El servicio valida `almacen.negocio_id` | Check 17 |
| I-06 | El proveedor del movimiento es del mismo negocio | RNF-15 | El servicio valida `proveedor.negocio_id` | Check 18 |
| I-07 | El responsable del movimiento pertenece al negocio | RN-03 | El servicio valida la vinculación | Check 19 |
| I-08 | El responsable del almacén pertenece al negocio | RN-03 | El servicio valida la vinculación | Check 19 |
| I-09 | Un rol predeterminado no pertenece a ningún negocio | RF-43 | El servicio crea roles con `negocio_id` explícito | Check 20 |

---

## 3. Invariantes que el DDL sí expresa

| Regla | Mecanismo |
| --- | --- |
| Existencias nunca negativas (RN-07, RNF-16) | `CHECK (cantidad_actual >= 0)` |
| Cantidad de movimiento mayor que cero (RD-07) | `CHECK (cantidad > 0)` |
| Precio de venta ≥ precio de compra (RD-05) | `CHECK (precio_venta >= precio_compra)` |
| Stock máximo ≥ stock mínimo (RD-05) | `CHECK (stock_maximo >= stock_minimo)` |
| SKU único por negocio (RD-09) | `UNIQUE (negocio_id, sku)` |
| NIT único en todo el sistema (RD-09) | `UNIQUE (nit)` |
| Un usuario, un rol por negocio (RD-04) | `UNIQUE (usuario_id, negocio_id)` |
| Número de movimiento único por negocio (RD-07) | `UNIQUE (negocio_id, numero)` |
| El token de sesión nunca se guarda en claro | `PRIMARY KEY (token_hash)` = SHA-256 |
| Los registros no se borran (RD-08) | `ON DELETE RESTRICT` en todas las llaves |

---

## 4. Decisiones de diseño que salieron de la revisión

| Decisión | Por qué |
| --- | --- |
| `movimiento_detalle.signo` (+1 / −1) con `cantidad` siempre positiva | Un aumento y una disminución quedaban indistinguibles con `cantidad` negativa; el `CHECK (cantidad > 0)` lo prohibía |
| `movimiento_detalle.almacen_id` + `almacen_destino_id` (solo traslados) | El modelo con origen/destino separables no era portable: `CHECK` con `IS NOT NULL` no existe en MySQL |
| El consecutive no lo genera el modelo, lo genera el servicio con `UPDATE ... SET consecutivo = LAST_INSERT_ID(consecutivo + 1)` dentro de la transacción | Evita números repetidos y huecos bajo concurrencia (RF-35, RN-07) |
| La expiración de sesión es deslizante | RNF-13 dice «30 minutos **de inactividad**», no «30 minutos desde el inicio» |
| La cookie lleva el token y la base guarda su SHA-256 | Si alguien lee la base, no puede suplantar a nadie |
| `@AllowNoBusiness()` es opt-in, no opt-out | Cierre por defecto: un endpoint sin negocio activo se rechaza salvo que lo diga explícitamente |
| Los guards globales dependen de servicios, no de repositorios | Los repositorios viven en el scope de su módulo y no se pueden inyectar en un guard global |
| `connectorPackage: 'mysql2'` explícito en TypeORM | TypeORM carga `mysql` por defecto y solo cae a `mysql2` si la carga falla; en Jest la carga de un módulo ausente devuelve basura en vez de fallar |

---

## 5. Errores encontrados y corregidos en la revisión

| # | Error | Consecuencia si no se corrige |
| --- | --- | --- |
| E-01 | La bitácora referenciaba el movimiento `1` en los tres negocios | Referencia cruzada entre negocios en la tabla de auditoría (RNF-15) |
| E-02 | `schema.sql` y `seed.sql` tenían fija la base `inventory_manager` | Imposible cargar el mismo esquema en la base de pruebas |
| E-03 | El decorador de permisos generaba `['CONFIGURACION', 'EDITAR']` en vez de `'CONFIGURACION:EDITAR'` | Todos los endpoints con permiso devolvían 403 al administrador |
| E-04 | `RateLimitService` con parámetros primitivos en el constructor | La API no arrancaba: error de inyección de dependencias |
| E-05 | El guard global inyectaba repositorios | La API no arrancaba: los repositorios no están en el scope del módulo raíz |
| E-06 | Sin `connectorPackage: 'mysql2'` | La conexión a la base fallaba en el entorno de pruebas |
| E-07 | `tsconfig` compilaba `test/` y dejaba el artefacto en `dist/src/` | El `start:prod` no encontraba el archivo y el caché de TypeORMMintiía emitir |
| E-08 | `ultimo_acceso` se guardaba como fecha sin hora | `DATETIME` truncado a medianoche |
| E-09 | `ConfigService` devolvia cadenas y `bcrypt.hash` recibia `'10'` en vez de `10` | **La recuperacion de contrasena fallaba con 500 en produccion** |
| E-10 | La semilla dejaba `negocio.consecutivo_movimiento` en 0 | La API generaba un MOV-0001 que ya existia: 409 en el primer movimiento |
| E-11 | La matriz rol-modulo del SRS no da permiso de anulacion a **ningun** rol | Anular un movimiento daba 403 a todo el mundo, incluido el administrador |
| E-12 | El detalle del producto llamaba `existencias` a un numero y a una lista | La interfaz recibia un tipo distinto segun el endpoint |
| E-13 | `leftJoin` sin `AndSelect` en los listados | Los nombres de categoria, proveedor y almacen salian `null` |
| E-14 | `@Query()` sin nombre junto a `@Query('formato')` en el mismo endpoint | La exportacion de reportes fallaba con 400: el validador recibia los demas parametros de la URL |
| E-15 | `save()` no carga las relaciones de TypeORM | La respuesta de crear usuario salia con todos los campos en `null` |
| E-16 | Las consultas crudas devolvian las fechas como objetos `Date` | Las fechas se mostraban como `Wed Dec 02 2026` en vez de `AAAA-MM-DD`: incumplimiento de RNF-04 |
| E-17 | `leftJoin` sin `AndSelect` en el historial del producto | El historial de movimientos salia vacio y React avisaba de claves duplicadas |
| E-18 | La semilla usaba fechas fijas (2026) | El tablero calcula su ventana de 6 meses con el reloj del servidor: en unos meses se verian meses vacios |
| E-19 | El generador del dataset de carga escapaba los valores pero no los entrecomillaba | SQL invalido al cargar los 50 negocios |
| E-20 | Tres tablas del dataset de carga tenian un valor mas o menos de los que pedian las columnas | Error 1136 al insertar |
| E-21 | El precio de venta podia quedar por debajo del de compra en el dataset de carga | El CHECK del esquema lo detecto: el generador no cumplia RD-05 |
| E-22 | La sesion se renovaba en CADA peticion (una escritura por peticion) | Con 100 usuarios concurrentes la base se saturaba sin aportar nada |
| E-23 | El script de carga usaba la fecha UTC mientras la API valida la fecha de Colombia | Las operaciones se rechazaban con FECHA_FUTURA: la API tenia razon |

| E-19 | El generador del dataset de carga escapaba los valores pero no los entrecomillaba | SQL invalido al cargar los 50 negocios |
| E-20 | Tres tablas del dataset de carga tenian un valor mas o menos de los que pedian las columnas | Error 1136 al insertar |
| E-21 | El precio de venta podia quedar por debajo del de compra en el dataset de carga | El CHECK del esquema lo detecto: el generador no cumplia RD-05 |
| E-22 | La sesion se renovaba en CADA peticion (una escritura por peticion) | Con 100 usuarios concurrentes la base se saturaba sin aportar nada |
| E-23 | El script de carga usaba la fecha UTC mientras la API valida la fecha de Colombia | Las operaciones se rechazaban con FECHA_FUTURA: la API tenia razon |

### 5.1 Hallazgos de la revision de la Fase 3

| # | Hallazgo | Decision tomada |
| --- | --- | --- |
| H-01 | **La matriz rol-modulo del SRS (4.2) no incluye el permiso de anular movimientos.** Ningun rol puede anular nada, pero RN-06 exige que los movimientos se anulen | Se creo el permiso `MOVIMIENTOS:EDITAR` y se asigno al Administrador y al Encargado de inventario. **Queda pendiente de confirmacion del docente (acta, punto 14)** |
| H-02 | El SRS no tiene historia de usuario para anular movimientos (son 37 HU y ninguna es la de anulacion) | Se propone la **HU-38 «Anular movimiento»** (acta, punto 15) |
| H-03 | Los movimientos son inmutables (RN-06) pero las pruebas los borraban al limpiar | Las pruebas ya no borran movimientos: dejarian huecos en la numeracion, porque el consecutivo del negocio ya avanzo |

