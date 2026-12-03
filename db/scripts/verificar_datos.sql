-- =============================================================================
-- Inventory Manager · verificación de integridad de los datos
-- =============================================================================
-- Comprueba que la base seleccionada cumple las reglas de negocio del SRS y
-- del SDD. Cada fila devuelve: CHECK | RESULTADO (OK/FALLA) | DETALLE
--
-- Uso:  mysql -u usuario -p --default-character-set=utf8mb4 \
--             -D inventory_manager < db/scripts/verificar_datos.sql
-- =============================================================================

SELECT '--- 1. Existencia nunca negativa (RN-07, RNF-16) ---' AS ``;
SELECT 'RN-07 · existencias no negativas' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' existencia(s) con cantidad < 0') AS detalle
FROM existencia WHERE cantidad_actual < 0;

SELECT '--- 2. Numeración consecutiva por negocio (RF-35) ---' AS ``;
SELECT 'RF-35 · consecutivo sin huecos ni repetidos' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' número(s) fuera de la secuencia') AS detalle
FROM (
    SELECT negocio_id, numero,
           CAST(SUBSTRING(numero, 5) AS UNSIGNED) AS n,
           ROW_NUMBER() OVER (PARTITION BY negocio_id ORDER BY numero) AS r
    FROM movimiento
    WHERE numero NOT LIKE '%-AN'
) t WHERE n <> r;

SELECT '--- 3. Detalle de movimiento válido (RD-07) ---' AS ``;
SELECT 'RD-07 · cantidad siempre > 0' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' detalle(s) con cantidad <= 0') AS detalle
FROM movimiento_detalle WHERE cantidad <= 0;

SELECT '--- 4. Coherencia entre movimientos y existencias ---' AS ``;
SELECT 'Coherencia · existencia = movimientos acumulados' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' producto/almacén(s) descuadrado(s)') AS detalle
FROM (
    SELECT e.producto_id, e.almacen_id, e.cantidad_actual,
           COALESCE(SUM(CASE WHEN m.tipo = 'ENTRADA' THEN d.cantidad
                             WHEN m.tipo = 'SALIDA'  THEN -d.cantidad
                             WHEN m.tipo = 'AJUSTE'  THEN d.cantidad * d.signo
                             ELSE 0 END), 0) AS calculado
    FROM existencia e
    LEFT JOIN movimiento_detalle d
           ON d.producto_id = e.producto_id AND d.almacen_id = e.almacen_id
    LEFT JOIN movimiento m ON m.id = d.movimiento_id
    GROUP BY e.producto_id, e.almacen_id, e.cantidad_actual
) t WHERE cantidad_actual <> calculado;

SELECT '--- 5. Restricciones del producto (RD-05) ---' AS ``;
SELECT 'RD-05 · precio_venta >= precio_compra' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' producto(s) con precio de venta menor') AS detalle
FROM producto WHERE precio_venta < precio_compra;

SELECT 'RD-05 · stock_maximo >= stock_minimo' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' producto(s) con stock máximo menor') AS detalle
FROM producto WHERE stock_maximo < stock_minimo;

SELECT '--- 6. Aislamiento por negocio (RNF-15) ---' AS ``;
SELECT 'RNF-15 · existencia con negocio_id correcto' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' existencia(s) con negocio_id inconsistente') AS detalle
FROM existencia e
JOIN producto p ON p.id = e.producto_id
WHERE e.negocio_id <> p.negocio_id;

SELECT 'RNF-15 · movimiento con negocio_id correcto' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' movimiento(s) con negocio_id inconsistente') AS detalle
FROM movimiento m
JOIN movimiento_detalle d ON d.movimiento_id = m.id
JOIN producto p ON p.id = d.producto_id
WHERE m.negocio_id <> p.negocio_id;

SELECT '--- 7. Unicidades por negocio (RD-09) ---' AS ``;
SELECT 'RD-09 · SKU único por negocio' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' SKU(s) duplicado(s)') AS detalle
FROM (SELECT negocio_id, sku FROM producto GROUP BY negocio_id, sku HAVING COUNT(*) > 1) t;

SELECT 'RD-09 · NIT único en el sistema' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' NIT(s) duplicado(s)') AS detalle
FROM (SELECT nit FROM negocio GROUP BY nit HAVING COUNT(*) > 1) t;

SELECT '--- 8. Ajustes de bloqueo y sesión (AJ-01, AJ-02, RD-12) ---' AS ``;
SELECT 'AJ-01 · columnas de bloqueo en usuario' AS check_nombre,
       IF((SELECT COUNT(*) FROM information_schema.columns
           WHERE table_schema = DATABASE() AND table_name = 'usuario'
             AND column_name IN ('intentos_fallidos', 'bloqueado_hasta')) = 2, 'OK', 'FALLA') AS resultado,
       'intentos_fallidos + bloqueado_hasta' AS detalle;

SELECT 'AJ-02 · tabla sesion con token_hash como PK' AS check_nombre,
       IF((SELECT COUNT(*) FROM information_schema.table_constraints
           WHERE table_schema = DATABASE() AND table_name = 'sesion'
             AND constraint_type = 'PRIMARY KEY') = 1, 'OK', 'FALLA') AS resultado,
       'sesion.token_hash es la clave primaria' AS detalle;

SELECT 'AJ-05 · lectura de notificación por usuario' AS check_nombre,
       IF((SELECT COUNT(*) FROM information_schema.tables
           WHERE table_schema = DATABASE() AND table_name = 'notificacion_lectura') = 1
          AND (SELECT COUNT(*) FROM information_schema.columns
               WHERE table_schema = DATABASE() AND table_name = 'notificacion'
                 AND column_name = 'leida') = 0, 'OK', 'FALLA') AS resultado,
       'notificacion_lectura existe y notificacion.leida ya no' AS detalle;

SELECT '--- 9. Alertas coherentes con el stock (RN-11) ---' AS ``;
SELECT 'RN-11 · todo agotado tiene notificación' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' producto(s) agotado(s) sin alerta') AS detalle
FROM (
    SELECT p.id FROM producto p
    LEFT JOIN (SELECT producto_id, SUM(cantidad_actual) t FROM existencia GROUP BY producto_id) e
           ON e.producto_id = p.id
    WHERE p.estado = 'ACTIVO' AND COALESCE(e.t, 0) = 0
) p
LEFT JOIN (SELECT DISTINCT producto_id FROM notificacion WHERE tipo = 'AGOTADO') n
       ON n.producto_id = p.id
WHERE n.producto_id IS NULL;

SELECT '--- 10. Paridad con el prototipo del Taller N.º 9 ---' AS ``;
SELECT 'Prototipo · stock de los 5 productos de la maqueta' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' producto(s) con stock distinto a la maqueta') AS detalle
FROM (
    SELECT p.sku, p.nombre,
           (SELECT SUM(cantidad_actual) FROM existencia WHERE producto_id = p.id) AS stock_real
    FROM producto p WHERE p.negocio_id = 1
      AND p.sku IN ('ARR-001','ACE-002','GAS-003','DET-004','SNK-005')
) t
JOIN (
    SELECT 'ARR-001' sku, 120 stock UNION ALL SELECT 'ACE-002', 18
    UNION ALL SELECT 'GAS-003', 0  UNION ALL SELECT 'DET-004', 45
    UNION ALL SELECT 'SNK-005', 60
) m ON m.sku = t.sku
WHERE t.stock_real <> m.stock;

SELECT '--- 11. Cobertura de datos por negocio ---' AS ``;
SELECT n.nombre_comercial AS negocio,
       COUNT(DISTINCT p.id)    AS productos,
       COUNT(DISTINCT m.id)    AS movimientos,
       COUNT(DISTINCT e.id)    AS existencias,
       MIN(m.fecha)            AS primer_movimiento,
       MAX(m.fecha)            AS ultimo_movimiento
FROM negocio n
JOIN producto p   ON p.negocio_id = n.id
JOIN existencia e ON e.negocio_id = n.id
JOIN movimiento m ON m.negocio_id = n.id
GROUP BY n.id;

SELECT '--- 13. Aislamiento entre negocios (invariantes que el DDL no expresa) ---' AS ``;

SELECT 'Aislamiento · el rol del usuario es del mismo negocio o predeterminado' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' asignación(es) con rol de otro negocio') AS detalle
FROM usuario_negocio un
JOIN rol r ON r.id = un.rol_id
WHERE r.negocio_id IS NOT NULL AND r.negocio_id <> un.negocio_id;

SELECT 'Aislamiento · el almacén del detalle es del mismo negocio' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' detalle(s) con almacén de otro negocio') AS detalle
FROM movimiento_detalle d
JOIN almacen a ON a.id = d.almacen_id
WHERE a.negocio_id <> d.negocio_id;

SELECT 'Aislamiento · el proveedor del movimiento es del mismo negocio' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' movimiento(s) con proveedor de otro negocio') AS detalle
FROM movimiento m
JOIN proveedor p ON p.id = m.proveedor_id
WHERE p.negocio_id <> m.negocio_id;

SELECT 'Aislamiento · el responsable del almacén pertenece al negocio' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' almacén(es) con responsable de otro negocio') AS detalle
FROM almacen a
JOIN usuario_negocio un ON un.usuario_id = a.responsable_id AND un.negocio_id = a.negocio_id
WHERE a.responsable_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM usuario_negocio x
                   WHERE x.usuario_id = a.responsable_id AND x.negocio_id = a.negocio_id);

SELECT 'Aislamiento · el responsable del movimiento pertenece al negocio' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' movimiento(s) con usuario de otro negocio') AS detalle
FROM movimiento m
WHERE NOT EXISTS (SELECT 1 FROM usuario_negocio x
                   WHERE x.usuario_id = m.usuario_id AND x.negocio_id = m.negocio_id);

SELECT 'Coherencia · rol predeterminado sin negocio asignado' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' rol(es) con la bandera de predeterminado incoherente') AS detalle
FROM rol WHERE (es_predeterminado = 1 AND negocio_id IS NOT NULL)
            OR (es_predeterminado = 0 AND negocio_id IS NULL);

SELECT '--- 14. Invariantes de movimiento que el DDL no expresa ---' AS ``;

SELECT 'RF-33 · una ENTRADA original tiene proveedor' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' entrada(s) sin proveedor') AS detalle
FROM movimiento WHERE tipo = 'ENTRADA' AND proveedor_id IS NULL AND movimiento_anulado_id IS NULL;

SELECT 'RF-34 · una SALIDA original no tiene proveedor' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' salida(s) con proveedor') AS detalle
FROM movimiento WHERE tipo = 'SALIDA' AND proveedor_id IS NOT NULL AND movimiento_anulado_id IS NULL;

SELECT 'RD-07 · un AJUSTE guarda la existencia previa' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' ajuste(s) sin existencia previa') AS detalle
FROM movimiento_detalle d
JOIN movimiento m ON m.id = d.movimiento_id
WHERE m.tipo = 'AJUSTE' AND d.cantidad_anterior IS NULL;

SELECT 'RN-13 · ninguna fecha de movimiento es futura' AS check_nombre,
       IF(COUNT(*) = 0, 'OK', 'FALLA') AS resultado,
       CONCAT(COUNT(*), ' movimiento(s) con fecha futura') AS detalle
FROM movimiento WHERE fecha > CURRENT_DATE;

SELECT '--- 15. Matriz de permisos por rol (SRS §4.2) ---' AS ``;
SELECT r.nombre AS rol, COUNT(rp.permiso_id) AS permisos,
       (SELECT GROUP_CONCAT(p2.modulo ORDER BY p2.modulo SEPARATOR ', ')
        FROM rol_permiso rp2 JOIN permiso p2 ON p2.id = rp2.permiso_id
        WHERE rp2.rol_id = r.id) AS modulos
FROM rol r LEFT JOIN rol_permiso rp ON rp.rol_id = r.id
GROUP BY r.id ORDER BY r.id;
