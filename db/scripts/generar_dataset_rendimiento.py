#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inventory Manager · generador del conjunto de datos de rendimiento.

Crea una base separada (inventory_manager_perf) con el peor caso que
describen los requisitos no funcionales:

  · RNF-08 : 10.000 productos por negocio, para medir el tiempo de un listado
             paginado.
  · RNF-10 : 50 negocios con 100 usuarios concurrentes.

El hash de la contrasena se calcula UNA sola vez y se comparte: 250 usuarios
con la misma contrasena no necesitan 250 hash bcrypt.

Uso:  python3 db/scripts/generar_dataset_rendimiento.py [nombre_base]
"""

import crypt
import os
import subprocess
import sys

NOMBRE_BASE = sys.argv[1] if len(sys.argv) > 1 else 'inventory_manager_perf'
NEGOCIOS = 50
PRODUCTOS_POR_NEGOCIO = 10000
USUARIOS_POR_NEGOCIO = 2
CONTRASENA = 'PerfCarga2026*'
LOTE = 2000

CATALOGOS = """
INSERT INTO tipo_negocio (id, nombre) VALUES
  (1, 'Tienda'), (2, 'Supermercado'), (3, 'Veterinaria');
INSERT INTO unidad_medida (id, nombre, abreviatura) VALUES
  (1, 'Unidad', 'UND'), (2, 'Kilogramo', 'KG'), (3, 'Litro', 'L'), (4, 'Caja', 'CJA');
INSERT INTO motivo_movimiento (id, tipo, nombre, requiere_observacion) VALUES
  (1, 'SALIDA', 'Venta', 0), (2, 'SALIDA', 'Merma', 1),
  (3, 'AJUSTE', 'Conteo fisico', 0), (4, 'AJUSTE', 'Error de registro', 1);
INSERT INTO permiso (id, modulo, accion) VALUES
  (1, 'PRODUCTOS', 'CONSULTAR'), (2, 'PRODUCTOS', 'CREAR'), (3, 'PRODUCTOS', 'EDITAR'),
  (4, 'PRODUCTOS', 'ELIMINAR'), (5, 'INVENTARIO', 'CONSULTAR'),
  (6, 'ENTRADAS', 'CONSULTAR'), (7, 'ENTRADAS', 'CREAR'),
  (8, 'SALIDAS', 'CONSULTAR'), (9, 'SALIDAS', 'CREAR'),
  (10, 'AJUSTES', 'CONSULTAR'), (11, 'AJUSTES', 'CREAR'),
  (12, 'MOVIMIENTOS', 'CONSULTAR'), (13, 'MOVIMIENTOS', 'EDITAR'),
  (14, 'DASHBOARD', 'CONSULTAR'), (15, 'REPORTES', 'CONSULTAR');
INSERT INTO rol (id, negocio_id, nombre, descripcion, es_predeterminado, estado) VALUES
  (1, NULL, 'ADMINISTRADOR', 'Acceso total', 1, 'ACTIVO'),
  (2, NULL, 'OPERADOR', 'Registra entradas y salidas', 1, 'ACTIVO');
INSERT INTO rol_permiso (rol_id, permiso_id) SELECT 1, id FROM permiso;
INSERT INTO rol_permiso (rol_id, permiso_id) SELECT 2, id FROM permiso
  WHERE id IN (5, 6, 7, 8, 9, 10, 11, 12, 14);
"""

INDICES = """
CREATE INDEX idx_prod_neg_nombre ON producto (negocio_id, nombre);
CREATE INDEX idx_prod_neg_cat ON producto (negocio_id, categoria_id, estado);
CREATE INDEX idx_exist_neg_prod ON existencia (negocio_id, producto_id);
CREATE INDEX idx_exist_alm ON existencia (almacen_id);
ANALYZE TABLE producto, existencia;
"""


def ejecutar(sql, base=None):
    comando = ['mysql', '-uroot', '--default-character-set=utf8mb4']
    if base:
        comando.append(base)
    proceso = subprocess.run(comando, input=sql, text=True, capture_output=True, check=False)
    if proceso.returncode != 0:
        print(proceso.stderr.strip()[-900:])
        raise SystemExit('Error de MySQL')


def escape(valor):
    """Devuelve el valor como literal SQL, entre comillas simples."""
    return "'" + str(valor).replace('\\', '\\\\').replace("'", "''") + "'"


def lotes(filas):
    for inicio in range(0, len(filas), LOTE):
        yield filas[inicio:inicio + LOTE]


def volcar(base, tabla, columnas, filas):
    for lote in lotes(filas):
        ejecutar(
            'INSERT INTO ' + tabla + ' (' + columnas + ') VALUES ' + ','.join(lote) + ';',
            base,
        )


def main():
    hash_contrasena = crypt.crypt(CONTRASENA, crypt.mksalt(crypt.METHOD_BLOWFISH))
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    esquema = os.path.join(raiz, 'db', 'inventory_manager_schema.sql')

    print('1/6 · base de datos ' + NOMBRE_BASE)
    ejecutar('DROP DATABASE IF EXISTS ' + NOMBRE_BASE + ';')
    ejecutar('CREATE DATABASE ' + NOMBRE_BASE + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;')

    print('2/6 · esquema (21 tablas)')
    with open(esquema, encoding='utf-8') as archivo:
        ejecutar(archivo.read(), NOMBRE_BASE)

    print('3/6 · catalogos')
    ejecutar(CATALOGOS, NOMBRE_BASE)

    print('4/6 · negocios, usuarios, almacenes, categorias y proveedores')
    negocios, usuarios, vinculos = [], [], []
    almacenes, categorias, proveedores = [], [], []

    uid = 1
    for n in range(1, NEGOCIOS + 1):
        tipo = ((n - 1) % 3) + 1
        negocios.append(
            '(' + str(n)
            + ', ' + escape('900' + str(n).zfill(6) + '-' + str(n))
            + ', ' + escape('Negocio de carga ' + str(n))
            + ', ' + escape('Negocio de carga ' + str(n) + ' S.A.S.')
            + ', ' + str(tipo)
            + ", 'Activo', 1, 1)"
        )

        for u in range(USUARIOS_POR_NEGOCIO):
            correo = 'carga' + str(n).zfill(2) + str(u) + '@perf.local'
            usuarios.append(
                '(' + str(uid)
                + ", 'Carga', 'Usuario " + str(u) + "'"
                + ', ' + escape(correo)
                + ', NULL, ' + escape(hash_contrasena)
                + ", 0, NULL, 'ACTIVO', NULL)"
            )
            vinculos.append('(' + str(uid) + ', ' + str(n) + ", 1, '" + str(n) + "-01-01', 'ACTIVO')")
            uid += 1

        for a in range(1, 3):
            almacenes.append(
                '(' + str(n * 10 + a) + ', ' + str(n)
                + ', ' + escape('Almacen ' + str(a))
                + ', ' + escape('ALM-' + str(n) + '-' + str(a))
                + ", NULL, NULL, NULL, 'ACTIVO')"
            )

        for c in range(1, 6):
            categorias.append(
                '(' + str(n * 10 + c) + ', ' + str(n)
                + ', ' + escape('Categoria ' + str(c))
                + ', ' + escape('Categoria de carga ' + str(c))
                + ", 'ACTIVO')"
            )

        for p in range(1, 4):
            proveedores.append(
                '(' + str(n * 10 + p) + ', ' + str(n)
                + ", 'NIT', " + escape('900' + str(n).zfill(5) + str(p).zfill(3) + '-' + str(n))
                + ', ' + escape('Proveedor ' + str(p) + ' de carga ' + str(n))
                + ', NULL, NULL, NULL, NULL, NULL, ' + "'ACTIVO')"
            )

    volcar(NOMBRE_BASE, 'negocio',
           'id, nit, nombre_comercial, razon_social, tipo_negocio_id, estado, alerta_stock_bajo, resumen_semanal',
           negocios)
    volcar(NOMBRE_BASE, 'usuario',
           'id, nombre, apellidos, correo, telefono, hash_contrasena, intentos_fallidos, bloqueado_hasta, estado, ultimo_acceso',
           usuarios)
    volcar(NOMBRE_BASE, 'usuario_negocio', 'usuario_id, negocio_id, rol_id, fecha_vinculacion, estado', vinculos)
    volcar(NOMBRE_BASE, 'almacen',
           'id, negocio_id, nombre, codigo, descripcion, direccion, responsable_id, estado', almacenes)
    volcar(NOMBRE_BASE, 'categoria', 'id, negocio_id, nombre, descripcion, estado', categorias)
    volcar(NOMBRE_BASE, 'proveedor',
           'id, negocio_id, tipo_identificacion, numero_identificacion, razon_social, nombre_contacto, telefono, correo, direccion, ciudad, estado',
           proveedores)

    print('5/6 · productos y existencias (' + str(NEGOCIOS * PRODUCTOS_POR_NEGOCIO) + ')')
    total = 0
    for n in range(1, NEGOCIOS + 1):
        for inicio in range(0, PRODUCTOS_POR_NEGOCIO, LOTE):
            filas_productos = []
            filas_existencias = []
            for i in range(inicio, min(inicio + LOTE, PRODUCTOS_POR_NEGOCIO)):
                pid = (n - 1) * PRODUCTOS_POR_NEGOCIO + i + 1
                minimo = 10 + (i % 40)
                filas_productos.append(
                    '(' + str(pid) + ', ' + str(n)
                    + ', ' + escape('Producto ' + str(i + 1) + ' del negocio ' + str(n))
                    + ', ' + escape('SKU-' + str(n) + '-' + str(i + 1).zfill(6))
                    + ', ' + str(n * 10 + ((i % 5) + 1))
                    + ', ' + str(n * 10 + ((i % 3) + 1))
                    + ', ' + str(((i % 3) + 2))
                    + ', ' + str(1000 + (i % 900)) + '.00'
                    + ', ' + str(int((1000 + (i % 900)) * 1.35)) + '.00'
                    + ', ' + str(minimo) + ', ' + str(minimo * 10)
                    + ", 'ACTIVO')"
                )
                filas_existencias.append(
                    '(' + str(n) + ', ' + str(pid) + ', ' + str(n * 10 + 1) + ', ' + str(i % 200) + ')'
                )
            volcar(NOMBRE_BASE, 'producto',
                   'id, negocio_id, nombre, sku, categoria_id, proveedor_id, unidad_medida_id, '
                   'precio_compra, precio_venta, stock_minimo, stock_maximo, estado',
                   filas_productos)
            volcar(NOMBRE_BASE, 'existencia',
                   'negocio_id, producto_id, almacen_id, cantidad_actual', filas_existencias)
            total += len(filas_productos)
        print('   negocio ' + str(n) + ': ' + str(PRODUCTOS_POR_NEGOCIO) + ' productos')

    print('6/6 · indices de rendimiento')
    ejecutar(INDICES, NOMBRE_BASE)

    print('Listo: ' + NOMBRE_BASE + ' con ' + str(NEGOCIOS) + ' negocios y ' + str(total) + ' productos.')
    print('Usuarios: carga0100@perf.local ... carga' + str(NEGOCIOS) + '00@perf.local con contrasena ' + CONTRASENA)


if __name__ == '__main__':
    main()
