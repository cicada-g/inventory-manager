-- =============================================================================
-- Inventory Manager · Esquema de base de datos
-- MySQL 8.0 · motor InnoDB · utf8mb4
-- =============================================================================
-- Reconstruido a partir de:
--   · SRS v1.0  §3.4 (RD-01 a RD-12), §3.5 (RN-01 a RN-14)
--   · SDD v0.9  §5.1, §5.2, §5.3, §5.4, §5.5 (AJ-01 a AJ-06)
-- El script original `inventory_manager_schema.sql` (19 tablas) NO está en el
-- repositorio del equipo; esta versión aplica los ajustes ya acordados.
--
-- Contiene 21 tablas: las 19 del SRS + `sesion` (AJ-02) + `notificacion_lectura` (AJ-05)
--
-- Requisitos cubiertos: RNF-15, RNF-16, RNF-21, RD-02, RD-05 a RD-12
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET time_zone = '-05:00';

-- La base de datos debe existir y estar SELECCIONADA antes de ejecutar este
-- script. Asi el mismo esquema sirve para el entorno de desarrollo, para el de
-- pruebas y para cualquier otro, sin tocar el archivo:
--
--   mysql -u root -p -e "CREATE DATABASE inventory_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
--   mysql -u root -p inventory_manager < db/inventory_manager_schema.sql
--   mysql -u root -p inventory_manager_test < db/inventory_manager_schema.sql

-- =============================================================================
-- 4 CATÁLOGOS
-- =============================================================================

DROP TABLE IF EXISTS tipo_negocio;
CREATE TABLE tipo_negocio (
  id            TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(60)  NOT NULL,
  descripcion   VARCHAR(255) NULL,
  estado        ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tipo_negocio_nombre (nombre)
) ENGINE=InnoDB;

DROP TABLE IF EXISTS unidad_medida;
CREATE TABLE unidad_medida (
  id            TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre        VARCHAR(60)  NOT NULL,
  abreviatura   VARCHAR(10)  NOT NULL,
  estado        ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_unidad_medida_nombre (nombre)
) ENGINE=InnoDB;

-- Motivos de salida y de ajuste (RF-34, RF-32)
DROP TABLE IF EXISTS motivo_movimiento;
CREATE TABLE motivo_movimiento (
  id            SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tipo          ENUM('SALIDA','AJUSTE') NOT NULL,
  nombre        VARCHAR(80) NOT NULL,
  requiere_observacion TINYINT(1) NOT NULL DEFAULT 0,
  estado        ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_motivo_tipo_nombre (tipo, nombre)
) ENGINE=InnoDB;

-- Catálogo de permisos (módulo, acción) — cierra el punto abierto 12:
-- los permisos específicos de RF-45 (entradas, salidas, ajustes, exportar,
-- configurar) son módulos propios, no pares (módulo, acción) sueltos.
DROP TABLE IF EXISTS permiso;
CREATE TABLE permiso (
  id            SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  modulo        VARCHAR(40)  NOT NULL,
  accion        VARCHAR(40)  NOT NULL,
  descripcion   VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permiso_modulo_accion (modulo, accion)
) ENGINE=InnoDB;

-- =============================================================================
-- 5 SEGURIDAD Y ACCESO  (+ 1 tabla `sesion` = AJ-02)
-- =============================================================================

DROP TABLE IF EXISTS negocio;
CREATE TABLE negocio (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nit                     VARCHAR(20)  NOT NULL,
  nombre_comercial        VARCHAR(120) NOT NULL,
  razon_social            VARCHAR(160) NULL,
  tipo_negocio_id         TINYINT UNSIGNED NOT NULL,
  descripcion             VARCHAR(255) NULL,
  telefono                VARCHAR(30)  NULL,
  correo                  VARCHAR(120) NULL,
  direccion               VARCHAR(160) NULL,
  ciudad                  VARCHAR(80)  NULL,
  logo                    VARCHAR(255) NULL,
  -- AJ-03: consecutivo de movimientos por negocio (RF-35, RN-07)
  consecutivo_movimiento  INT UNSIGNED NOT NULL DEFAULT 0,
  -- RF-52 / RF-53: datos del negocio y preferencias
  alerta_stock_bajo       TINYINT(1)   NOT NULL DEFAULT 1,
  resumen_semanal         TINYINT(1)   NOT NULL DEFAULT 1,
  estado                  ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en               TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_negocio_nit (nit),
  KEY idx_negocio_tipo (tipo_negocio_id),
  CONSTRAINT fk_negocio_tipo FOREIGN KEY (tipo_negocio_id) REFERENCES tipo_negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS usuario;
CREATE TABLE usuario (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre            VARCHAR(80)  NOT NULL,
  apellidos         VARCHAR(80)  NOT NULL,
  correo            VARCHAR(120) NOT NULL,
  telefono          VARCHAR(30)  NULL,
  hash_contrasena   VARCHAR(255) NOT NULL,
  -- AJ-01: bloqueo de cuenta (RNF-13, RD-12)
  intentos_fallidos SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  bloqueado_hasta   DATETIME     NULL,
  estado            ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  ultimo_acceso     DATETIME     NULL,
  creado_en         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_correo (correo),
  KEY idx_usuario_estado (estado)
) ENGINE=InnoDB;

-- Roles predeterminados (negocio_id NULL) y roles propios de cada negocio
DROP TABLE IF EXISTS rol;
CREATE TABLE rol (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id        INT UNSIGNED NULL,          -- NULL = rol predeterminado (RF-43)
  nombre            VARCHAR(60) NOT NULL,
  descripcion       VARCHAR(255) NULL,
  es_predeterminado TINYINT(1) NOT NULL DEFAULT 0,
  estado            ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rol_negocio_nombre (negocio_id, nombre),
  KEY idx_rol_negocio (negocio_id),
  CONSTRAINT fk_rol_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS usuario_negocio;
CREATE TABLE usuario_negocio (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id        INT UNSIGNED NOT NULL,
  negocio_id        INT UNSIGNED NOT NULL,
  rol_id            INT UNSIGNED NOT NULL,
  fecha_vinculacion DATE NOT NULL,
  estado            ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_negocio (usuario_id, negocio_id),   -- RD-04
  KEY idx_un_negocio_estado (negocio_id, estado),
  CONSTRAINT fk_un_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_un_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_un_rol FOREIGN KEY (rol_id) REFERENCES rol (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS rol_permiso;
CREATE TABLE rol_permiso (
  rol_id            INT UNSIGNED NOT NULL,
  permiso_id        SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (rol_id, permiso_id),
  KEY idx_rp_permiso (permiso_id),
  CONSTRAINT fk_rp_rol FOREIGN KEY (rol_id) REFERENCES rol (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permiso FOREIGN KEY (permiso_id) REFERENCES permiso (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- AJ-02: sesiones en servidor (AD-06) — el token nunca se guarda en claro
DROP TABLE IF EXISTS sesion;
CREATE TABLE sesion (
  token_hash       CHAR(64)    NOT NULL,          -- SHA-256 del token de la cookie
  usuario_id       INT UNSIGNED NOT NULL,
  negocio_id       INT UNSIGNED NULL,             -- negocio activo (RF-05)
  creada_en        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultima_actividad DATETIME NOT NULL,             -- RNF-13: expiración por inactividad
  expira_en        DATETIME NOT NULL,             -- RNF-13: 30 min o 7 días
  recordar         TINYINT(1) NOT NULL DEFAULT 0,
  ip               VARCHAR(45) NULL,
  user_agent       VARCHAR(255) NULL,
  PRIMARY KEY (token_hash),
  KEY idx_sesion_usuario (usuario_id),
  KEY idx_sesion_negocio (negocio_id),
  KEY idx_sesion_expiracion (expira_en),
  CONSTRAINT fk_sesion_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sesion_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- =============================================================================
-- 4 GESTIÓN DEL CATÁLOGO
-- =============================================================================

DROP TABLE IF EXISTS categoria;
CREATE TABLE categoria (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id        INT UNSIGNED NOT NULL,
  nombre            VARCHAR(80)  NOT NULL,
  descripcion       VARCHAR(255) NULL,
  categoria_padre_id INT UNSIGNED NULL,           -- jerarquía opcional (RF-18)
  estado            ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categoria_negocio_nombre (negocio_id, nombre),   -- RD-09
  KEY idx_categoria_padre (categoria_padre_id),
  CONSTRAINT fk_categoria_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_categoria_padre FOREIGN KEY (categoria_padre_id) REFERENCES categoria (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS proveedor;
CREATE TABLE proveedor (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id          INT UNSIGNED NOT NULL,
  tipo_identificacion ENUM('NIT','CEDULA','RUT','NIT_EXTRAJUDICIAL','OTRO') NOT NULL DEFAULT 'NIT',
  numero_identificacion VARCHAR(32) NOT NULL,
  razon_social        VARCHAR(160) NOT NULL,
  nombre_contacto     VARCHAR(120) NULL,
  telefono            VARCHAR(30)  NULL,
  correo              VARCHAR(120) NULL,
  direccion           VARCHAR(160) NULL,
  ciudad              VARCHAR(80)  NULL,
  descripcion         VARCHAR(255) NULL,
  estado              ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_proveedor_negocio_ident (negocio_id, tipo_identificacion, numero_identificacion), -- RD-09
  KEY idx_proveedor_negocio_nombre (negocio_id, razon_social),
  CONSTRAINT fk_proveedor_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

DROP TABLE IF EXISTS producto;
CREATE TABLE producto (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id        INT UNSIGNED NOT NULL,
  nombre            VARCHAR(140) NOT NULL,
  sku               VARCHAR(40)  NOT NULL,
  codigo_barras     VARCHAR(40)  NULL,
  descripcion       VARCHAR(500) NULL,
  categoria_id      INT UNSIGNED NOT NULL,
  proveedor_id      INT UNSIGNED NOT NULL,
  unidad_medida_id  TINYINT UNSIGNED NOT NULL,
  precio_compra     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  precio_venta      DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  stock_minimo      INT UNSIGNED NOT NULL DEFAULT 0,
  stock_maximo      INT UNSIGNED NOT NULL DEFAULT 0,
  imagen            VARCHAR(255) NULL,
  estado            ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',  -- RN-05 (no se elimina)
  creado_en         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_producto_negocio_sku (negocio_id, sku),                -- RD-05, RD-09
  KEY idx_producto_negocio_nombre (negocio_id, nombre),
  KEY idx_producto_negocio_categoria_estado (negocio_id, categoria_id, estado),
  CONSTRAINT fk_producto_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_producto_categoria FOREIGN KEY (categoria_id) REFERENCES categoria (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_producto_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedor (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_producto_unidad FOREIGN KEY (unidad_medida_id) REFERENCES unidad_medida (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_producto_precios CHECK (precio_venta >= precio_compra),   -- RD-05
  CONSTRAINT ck_producto_stock   CHECK (stock_maximo >= stock_minimo)     -- RD-05
) ENGINE=InnoDB;

DROP TABLE IF EXISTS almacen;
CREATE TABLE almacen (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id    INT UNSIGNED NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  codigo        VARCHAR(20)  NOT NULL,
  descripcion   VARCHAR(255) NULL,
  direccion     VARCHAR(160) NULL,
  responsable_id INT UNSIGNED NULL,
  estado        ENUM('ACTIVO','INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  creado_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_almacen_negocio_codigo (negocio_id, codigo),           -- RD-09
  KEY idx_almacen_negocio (negocio_id),
  CONSTRAINT fk_almacen_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_almacen_responsable FOREIGN KEY (responsable_id) REFERENCES usuario (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- =============================================================================
-- 3 INVENTARIO
-- =============================================================================

-- Existencias por producto y almacén (RD-06, RNF-16)
DROP TABLE IF EXISTS existencia;
CREATE TABLE existencia (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id        INT UNSIGNED NOT NULL,   -- denormalizado para aislamiento y filtros
  producto_id       INT UNSIGNED NOT NULL,
  almacen_id        INT UNSIGNED NOT NULL,
  cantidad_actual   INT NOT NULL DEFAULT 0,
  fecha_actualizacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_existencia_producto_almacen (producto_id, almacen_id),  -- RD-06
  KEY idx_existencia_almacen (almacen_id),
  KEY idx_existencia_negocio (negocio_id),
  CONSTRAINT fk_existencia_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_existencia_producto FOREIGN KEY (producto_id) REFERENCES producto (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_existencia_almacen FOREIGN KEY (almacen_id) REFERENCES almacen (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_existencia_no_negativa CHECK (cantidad_actual >= 0)    -- RN-07, RNF-16
) ENGINE=InnoDB;

-- Encabezado de movimiento (RN-06: inmutable; solo se anula)
DROP TABLE IF EXISTS movimiento;
CREATE TABLE movimiento (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id        INT UNSIGNED NOT NULL,
  numero            VARCHAR(16) NOT NULL,                       -- MOV-0001 (RF-35)
  tipo              ENUM('ENTRADA','SALIDA','AJUSTE','TRASLADO') NOT NULL,
  estado            ENUM('COMPLETADO','ANULADO') NOT NULL DEFAULT 'COMPLETADO',
  fecha             DATE NOT NULL,                              -- RN-13: no puede ser futura
  proveedor_id      INT UNSIGNED NULL,                          -- ENTRADA (RF-33)
  usuario_id        INT UNSIGNED NOT NULL,                       -- responsable (RF-37)
  observaciones     VARCHAR(500) NULL,
  costo_total       DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  -- AJ-04: trazabilidad de la anulación (RN-06)
  movimiento_anulado_id INT UNSIGNED NULL,
  creado_en         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  anulado_en        DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_movimiento_negocio_numero (negocio_id, numero),  -- RD-07
  KEY idx_movimiento_negocio_fecha (negocio_id, fecha),
  KEY idx_movimiento_negocio_tipo_fecha (negocio_id, tipo, fecha),
  CONSTRAINT fk_movimiento_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movimiento_proveedor FOREIGN KEY (proveedor_id) REFERENCES proveedor (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movimiento_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movimiento_anulado FOREIGN KEY (movimiento_anulado_id) REFERENCES movimiento (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
  -- INVARIANTES QUE EL DDL NO PUEDE EXPRESAR (se validan en la capa de servicio
  -- y en db/scripts/verificar_datos.sql):
  --   · una ENTRADA siempre tiene proveedor (RF-33); una SALIDA o un AJUSTE nunca
  --   · la fecha no puede ser futura (RN-13)
  -- Motivo: MySQL no permite IS NOT NULL ni funciones no deterministas dentro
  -- de un CHECK. Se mantienen portables entre MySQL 8.0 y MariaDB.
) ENGINE=InnoDB;

-- Detalle del movimiento (RD-07: cantidad > 0; los ajustes guardan la existencia previa)
-- Modelo de almacenes: `almacen_id` es el almacén donde ocurre el movimiento
-- (destino en ENTRADA y AJUSTE, origen en SALIDA y TRASLADO).
-- `almacen_destino_id` se usa solo en TRASLADO (fuera de alcance en la 1.0).
DROP TABLE IF EXISTS movimiento_detalle;
CREATE TABLE movimiento_detalle (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  movimiento_id     INT UNSIGNED NOT NULL,
  negocio_id        INT UNSIGNED NOT NULL,
  producto_id       INT UNSIGNED NOT NULL,
  almacen_id        INT UNSIGNED NOT NULL,
  almacen_destino_id INT UNSIGNED NULL,   -- solo TRASLADO (RF-38)
  cantidad          INT NOT NULL,                                -- RD-07: > 0
  costo_unitario    DECIMAL(12,2) NULL,
  cantidad_anterior INT NULL,             -- solo ajustes (RD-07)
  signo             TINYINT NOT NULL DEFAULT 1,   -- solo ajustes: +1 aumento, -1 disminución
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_movdet_movimiento_producto (movimiento_id, producto_id),
  KEY idx_movdet_producto (producto_id),
  KEY idx_movdet_negocio (negocio_id),
  KEY idx_movdet_almacen (almacen_id),
  CONSTRAINT fk_movdet_movimiento FOREIGN KEY (movimiento_id) REFERENCES movimiento (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movdet_producto FOREIGN KEY (producto_id) REFERENCES producto (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movdet_almacen FOREIGN KEY (almacen_id) REFERENCES almacen (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_movdet_destino FOREIGN KEY (almacen_destino_id) REFERENCES almacen (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT ck_movdet_cantidad_positiva CHECK (cantidad > 0)   -- RD-07
) ENGINE=InnoDB;

-- =============================================================================
-- 4 APOYO: notificaciones, auditoría y recuperación
-- =============================================================================

-- Alertas (RF-11, RN-11). Sin columna `leida`: la lectura es por usuario (AJ-05).
DROP TABLE IF EXISTS notificacion;
CREATE TABLE notificacion (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id    INT UNSIGNED NOT NULL,
  tipo          ENUM('STOCK_BAJO','AGOTADO','TRASLADO_PENDIENTE') NOT NULL,
  producto_id   INT UNSIGNED NULL,
  almacen_id    INT UNSIGNED NULL,
  mensaje       VARCHAR(255) NOT NULL,
  activa        TINYINT(1) NOT NULL DEFAULT 1,   -- se apaga al dejar de aplicar
  creada_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_negocio_creada (negocio_id, creada_en),
  KEY idx_notif_producto_tipo (producto_id, tipo),
  CONSTRAINT fk_notif_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_notif_producto FOREIGN KEY (producto_id) REFERENCES producto (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_notif_almacen FOREIGN KEY (almacen_id) REFERENCES almacen (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- AJ-05: lectura de la notificación por usuario, no por negocio
DROP TABLE IF EXISTS notificacion_lectura;
CREATE TABLE notificacion_lectura (
  notificacion_id INT UNSIGNED NOT NULL,
  usuario_id      INT UNSIGNED NOT NULL,
  leida_en        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (notificacion_id, usuario_id),
  KEY idx_nl_usuario (usuario_id),
  CONSTRAINT fk_nl_notificacion FOREIGN KEY (notificacion_id) REFERENCES notificacion (id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_nl_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Bitácora de auditoría (RF-55, RNF-19): solo se inserta, nunca se edita
DROP TABLE IF EXISTS bitacora_actividad;
CREATE TABLE bitacora_actividad (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  negocio_id     INT UNSIGNED NULL,
  usuario_id     INT UNSIGNED NULL,
  usuario_email  VARCHAR(120) NULL,   -- se conserva aunque el usuario se desactive
  accion         VARCHAR(40)  NOT NULL,   -- CREAR, EDITAR, DESACTIVAR, REACTIVAR, MOVIMIENTO...
  entidad        VARCHAR(40)  NOT NULL,   -- PRODUCTO, MOVIMIENTO, USUARIO...
  entidad_id     INT UNSIGNED NULL,
  descripcion    VARCHAR(500) NULL,
  datos_antes    JSON NULL,
  datos_despues  JSON NULL,
  ip             VARCHAR(45) NULL,
  user_agent     VARCHAR(255) NULL,
  creada_en      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_bitacora_negocio_creada (negocio_id, creada_en),
  KEY idx_bitacora_usuario (usuario_id),
  KEY idx_bitacora_entidad (entidad, entidad_id),
  CONSTRAINT fk_bitacora_negocio FOREIGN KEY (negocio_id) REFERENCES negocio (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_bitacora_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Recuperación de contraseña (RF-03, RD-10, RN-14)
DROP TABLE IF EXISTS recuperacion_contrasena;
CREATE TABLE recuperacion_contrasena (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED NOT NULL,
  token_hash   CHAR(64) NOT NULL,      -- SHA-256 del token; nunca el token en claro
  expira_en    DATETIME NOT NULL,      -- RN-14: 30 minutos
  usado        TINYINT(1) NOT NULL DEFAULT 0,
  creado_en    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usado_en     DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_recuperacion_token (token_hash),
  KEY idx_recuperacion_usuario (usuario_id),
  CONSTRAINT fk_recuperacion_usuario FOREIGN KEY (usuario_id) REFERENCES usuario (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- FIN DEL ESQUEMA · 21 tablas
--   catálogos ............  4  (tipo_negocio, unidad_medida, motivo_movimiento, permiso)
--   seguridad/acceso .....  6  (negocio, usuario, rol, usuario_negocio, rol_permiso, sesion)
--   catálogo del negocio .  4  (categoria, proveedor, producto, almacen)
--   inventario ...........  3  (existencia, movimiento, movimiento_detalle)
--   apoyo ................  4  (notificacion, notificacion_lectura, bitacora_actividad,
--                                   recuperacion_contrasena)
-- =============================================================================
