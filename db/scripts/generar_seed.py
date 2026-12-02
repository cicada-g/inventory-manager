#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inventory Manager · generador de datos de prueba
================================================
Produce `db/seed.sql` con catálogos, roles predeterminados, 3 negocios,
~500 productos y 6 meses de movimientos (mayo-noviembre de 2026).

El stock de `existencia` NO se escribe al azar: se calcula reproduciendo los
movimientos en orden cronológico. Así el historial y las existencias siempre
cuadran (es la prueba de que el modelo de datos sirve).

Datos de la tienda "Comercializadora El Progreso" tomados del prototipo del
Taller N.º 9, para que la interfaz real muestre las mismas cosas que la maqueta.

Uso:  python3 db/scripts/generar_seed.py [salida.sql]
"""

import os
import random
import sys
from datetime import date, timedelta
import crypt

random.seed(42)  # reproducible: el mismo seed, el mismo SQL

SALIDA = sys.argv[1] if len(sys.argv) > 1 else "db/seed.sql"

# El historial se genera RELATIVO a la fecha en que se corre el script.
# Con fechas fijas, en unos meses el tablero mostraria meses vacios: el
# dashboard calcula la ventana de 6 meses a partir del reloj del servidor.
# Los datos de prueba deben verse siempre recientes.
HOY = date.today()
FECHA_FIN = HOY - timedelta(days=12)             # ninguna fecha futura (RN-13)
# 7 meses de operación: el tablero muestra los últimos 6 (RF-09), y con un mes
# extra la ventana siempre cae dentro del histórico y no se ve a medias
FECHA_INICIO = FECHA_FIN - timedelta(days=213)
FECHA_CARGA = FECHA_INICIO - timedelta(days=50)  # la carga inicial es anterior a la
                                                # ventana de 6 meses: así la gráfica
                                                # no muestra un pico artificial
PASSWORD = "Inventario2026*"       # contraseña de todos los usuarios de prueba

out = []
def w(line=""):
    out.append(line)

def q(value):
    """Escapa y entrecomilla un literal SQL."""
    if value is None:
        return "NULL"
    if isinstance(value, (int, float)):
        return str(value)
    s = str(value).replace("\\", "\\\\").replace("'", "''")
    return "'" + s + "'"

def hash_pw(pw):
    return crypt.crypt(pw, crypt.mksalt(crypt.METHOD_BLOWFISH))

# =============================================================================
# 1. CATÁLOGOS
# =============================================================================

TIPOS_NEGOCIO = [
    (1, "Tienda", "Comercio minorista de barrio con mostrador y bodega"),
    (2, "Supermercado", "Autogestión y cadenas de alimentación"),
    (3, "Veterinaria", "Clínica y tienda de productos veterinarios"),
]

UNIDADES = [
    (1, "Unidad", "UND"), (2, "Libra", "LB"), (3, "Kilogramo", "KG"),
    (4, "Gramo", "GR"), (5, "Litro", "L"), (6, "Galón", "GAL"),
    (7, "Caja", "CJA"), (8, "Paquete", "PAQ"), (9, "Metro", "M"),
]

MOTIVOS = [
    (1, "SALIDA", "Venta", 0),
    (2, "SALIDA", "Venta con devolución", 1),
    (3, "SALIDA", "Merma", 1),
    (4, "SALIDA", "Consumo interno", 1),
    (5, "SALIDA", "Producto vencido", 1),
    (6, "AJUSTE", "Conteo físico", 0),
    (7, "AJUSTE", "Producto dañado", 1),
    (8, "AJUSTE", "Vencimiento", 1),
    (9, "AJUSTE", "Error de registro", 1),
    (10, "AJUSTE", "Devolución de cliente", 1),
]

# Catálogo de permisos (módulo, acción). Los permisos específicos de RF-45
# (entradas, salidas, ajustes, exportar, configurar) son módulos propios.
PERMISOS = [
    ("DASHBOARD",   "CONSULTAR", "Ver el tablero de indicadores"),
    ("PRODUCTOS",   "CONSULTAR", "Ver el catálogo de productos"),
    ("PRODUCTOS",   "CREAR",     "Registrar productos"),
    ("PRODUCTOS",   "EDITAR",    "Editar productos"),
    ("PRODUCTOS",   "ELIMINAR",  "Desactivar y reactivar productos"),
    ("CATEGORIAS",  "CONSULTAR", "Ver categorías"),
    ("CATEGORIAS",  "CREAR",     "Registrar categorías"),
    ("CATEGORIAS",  "EDITAR",    "Editar categorías"),
    ("CATEGORIAS",  "ELIMINAR",  "Desactivar categorías"),
    ("PROVEEDORES", "CONSULTAR", "Ver proveedores"),
    ("PROVEEDORES", "CREAR",     "Registrar proveedores"),
    ("PROVEEDORES", "EDITAR",    "Editar proveedores"),
    ("PROVEEDORES", "ELIMINAR",  "Desactivar proveedores"),
    ("ALMACENES",   "CONSULTAR", "Ver almacenes"),
    ("ALMACENES",   "CREAR",     "Registrar almacenes"),
    ("ALMACENES",   "EDITAR",    "Editar almacenes"),
    ("ALMACENES",   "ELIMINAR",  "Desactivar almacenes"),
    ("INVENTARIO",  "CONSULTAR", "Ver existencias"),
    ("AJUSTES",     "CONSULTAR", "Ver historial de ajustes"),
    ("AJUSTES",     "CREAR",     "Aplicar ajustes de inventario"),
    ("ENTRADAS",    "CONSULTAR", "Ver historial de entradas"),
    ("ENTRADAS",    "CREAR",     "Registrar entradas de mercancía"),
    ("SALIDAS",     "CONSULTAR", "Ver historial de salidas"),
    ("SALIDAS",     "CREAR",     "Registrar salidas de mercancía"),
    ("MOVIMIENTOS", "CONSULTAR", "Ver el historial de movimientos"),
    ("MOVIMIENTOS", "EDITAR", "Anular movimientos de inventario"),
    ("USUARIOS",    "CONSULTAR", "Ver usuarios del negocio"),
    ("USUARIOS",    "CREAR",     "Registrar usuarios"),
    ("USUARIOS",    "EDITAR",    "Editar usuarios"),
    ("USUARIOS",    "ELIMINAR",  "Desactivar y reactivar usuarios"),
    ("ROLES",       "CONSULTAR", "Ver roles y permisos"),
    ("ROLES",       "CREAR",     "Crear roles personalizados"),
    ("ROLES",       "EDITAR",    "Configurar permisos de un rol"),
    ("ROLES",       "ELIMINAR",  "Eliminar roles personalizados sin usuarios"),
    ("REPORTES",    "CONSULTAR", "Ver reportes"),
    ("REPORTES",    "EXPORTAR",  "Exportar reportes a PDF y Excel"),
    ("CONFIGURACION","CONSULTAR","Ver la configuración del negocio"),
    ("CONFIGURACION","EDITAR",   "Editar los datos del negocio"),
    ("PERFIL",      "CONSULTAR", "Ver y editar el perfil propio"),
    ("AUDITORIA",   "CONSULTAR", "Consultar la bitácora de auditoría"),
]

# Matriz rol → módulo del SRS §4.2 (C=consultar, G=gestionar)
MATRIZ_ROLES = {
    "ADMINISTRADOR": ["DASHBOARD:CONSULTAR",
                      "PRODUCTOS:CONSULTAR", "PRODUCTOS:CREAR", "PRODUCTOS:EDITAR", "PRODUCTOS:ELIMINAR",
                      "CATEGORIAS:CONSULTAR", "CATEGORIAS:CREAR", "CATEGORIAS:EDITAR", "CATEGORIAS:ELIMINAR",
                      "PROVEEDORES:CONSULTAR", "PROVEEDORES:CREAR", "PROVEEDORES:EDITAR", "PROVEEDORES:ELIMINAR",
                      "ALMACENES:CONSULTAR", "ALMACENES:CREAR", "ALMACENES:EDITAR", "ALMACENES:ELIMINAR",
                      "INVENTARIO:CONSULTAR", "AJUSTES:CONSULTAR", "AJUSTES:CREAR",
                      "ENTRADAS:CONSULTAR", "ENTRADAS:CREAR", "SALIDAS:CONSULTAR", "SALIDAS:CREAR",
                      "MOVIMIENTOS:CONSULTAR", "MOVIMIENTOS:EDITAR",
                      "USUARIOS:CONSULTAR", "USUARIOS:CREAR", "USUARIOS:EDITAR", "USUARIOS:ELIMINAR",
                      "ROLES:CONSULTAR", "ROLES:CREAR", "ROLES:EDITAR", "ROLES:ELIMINAR",
                      "REPORTES:CONSULTAR", "REPORTES:EXPORTAR",
                      "CONFIGURACION:CONSULTAR", "CONFIGURACION:EDITAR",
                      "PERFIL:CONSULTAR", "AUDITORIA:CONSULTAR"],
    "ENCARGADO_INVENTARIO": ["DASHBOARD:CONSULTAR",
                             "PRODUCTOS:CONSULTAR", "PRODUCTOS:CREAR", "PRODUCTOS:EDITAR", "PRODUCTOS:ELIMINAR",
                             "CATEGORIAS:CONSULTAR", "CATEGORIAS:CREAR", "CATEGORIAS:EDITAR", "CATEGORIAS:ELIMINAR",
                             "PROVEEDORES:CONSULTAR", "PROVEEDORES:CREAR", "PROVEEDORES:EDITAR", "PROVEEDORES:ELIMINAR",
                             "ALMACENES:CONSULTAR",
                             "INVENTARIO:CONSULTAR", "AJUSTES:CONSULTAR", "AJUSTES:CREAR",
                             "ENTRADAS:CONSULTAR", "ENTRADAS:CREAR", "SALIDAS:CONSULTAR", "SALIDAS:CREAR",
                             "MOVIMIENTOS:CONSULTAR", "MOVIMIENTOS:EDITAR",
                             "REPORTES:CONSULTAR", "REPORTES:EXPORTAR",
                             "PERFIL:CONSULTAR"],
    "OPERADOR": ["INVENTARIO:CONSULTAR",
                 "ENTRADAS:CONSULTAR", "ENTRADAS:CREAR", "SALIDAS:CONSULTAR", "SALIDAS:CREAR",
                 "MOVIMIENTOS:CONSULTAR", "PERFIL:CONSULTAR"],
    "VENDEDOR_CAJERO": ["INVENTARIO:CONSULTAR",
                        "SALIDAS:CONSULTAR", "SALIDAS:CREAR", "PERFIL:CONSULTAR"],
    "AUDITOR_CONSULTA": ["DASHBOARD:CONSULTAR",
                         "PRODUCTOS:CONSULTAR", "CATEGORIAS:CONSULTAR", "PROVEEDORES:CONSULTAR",
                         "ALMACENES:CONSULTAR", "INVENTARIO:CONSULTAR", "MOVIMIENTOS:CONSULTAR",
                         "USUARIOS:CONSULTAR", "REPORTES:CONSULTAR", "PERFIL:CONSULTAR"],
}

ROLES = [
    (1, "ADMINISTRADOR", "Acceso total: usuarios, roles, configuración, inventario y reportes"),
    (2, "ENCARGADO_INVENTARIO", "Gestiona productos, categorías, proveedores, existencias y movimientos"),
    (3, "OPERADOR", "Registra entradas y salidas; consulta existencias y movimientos"),
    (4, "VENDEDOR_CAJERO", "Registra salidas por venta; consulta existencias"),
    (5, "AUDITOR_CONSULTA", "Solo consulta información y reportes; no modifica datos"),
]

# =============================================================================
# 2. CATÁLOGO DE PRODUCTOS POR TIPO DE NEGOCIO
#    (nombre, precio_compra, precio_venta, unidad, stock_min, stock_max)
# =============================================================================

CAT_TIENDA = {
    "Alimentos": [
        ("Arroz Diana 500 g", 1800, 2400, "Paquete", 24, 200),
        ("Aceite de girasol 1 L", 7800, 9500, "Litro", 12, 60),
        ("Azúcar Morena 1 kg", 3200, 4100, "Kilogramo", 20, 120),
        ("Harina de trigo 1 kg", 2700, 3500, "Kilogramo", 20, 120),
        ("Pasta spaghetti 500 g", 2600, 3400, "Paquete", 18, 100),
        ("Lenteja 500 g", 3100, 4000, "Paquete", 15, 90),
        ("Frijol verde 500 g", 3300, 4200, "Paquete", 15, 90),
        ("Maíz para sopa 500 g", 2400, 3100, "Paquete", 15, 90),
        ("Atún en lata 170 g", 3900, 5200, "Unidad", 24, 150),
        ("Leche entera 1 L", 3400, 4400, "Litro", 30, 200),
        ("Huevos AA 30 u", 12500, 15900, "Caja", 6, 30),
        ("Pan Tajado 500 g", 4200, 5400, "Paquete", 12, 80),
        ("Sal de mesa 1 kg", 1200, 1800, "Kilogramo", 20, 100),
        ("Aceite de oliva 500 ml", 18500, 22900, "Unidad", 6, 36),
        ("Vinagre blanco 1 L", 1900, 2600, "Litro", 12, 60),
        ("Café molido 250 g", 8900, 11500, "Paquete", 10, 60),
        ("Chocolate en polvo 300 g", 4600, 5900, "Paquete", 12, 72),
        ("Crema de leche 200 ml", 2200, 3000, "Unidad", 18, 90),
        ("Gelatina sabor 25 g", 1300, 1900, "Paquete", 24, 120),
        ("Pasta de tomate 400 g", 3100, 4100, "Unidad", 18, 90),
        ("Maicena 1 kg", 4300, 5500, "Kilogramo", 12, 60),
        ("Atún en aceite 170 g", 4100, 5400, "Unidad", 24, 150),
        ("Miel de abeja 250 g", 9500, 12500, "Unidad", 6, 36),
        ("Salsa de tomate 500 g", 2900, 3800, "Unidad", 18, 90),
    ],
    "Bebidas": [
        ("Gaseosa cola 1.5 L", 3500, 4800, "Unidad", 24, 120),
        ("Gaseosa naranja 2 L", 3900, 5300, "Unidad", 18, 90),
        ("Agua en bolsa 500 ml", 900, 1400, "Unidad", 40, 240),
        ("Jugo de naranja 1 L", 3100, 4200, "Litro", 18, 90),
        ("Cerveza lager 330 ml", 2400, 3400, "Unidad", 24, 144),
        ("Bebida isotónica 500 ml", 2100, 3100, "Unidad", 18, 96),
        ("Té frío 1 L", 2700, 3700, "Litro", 12, 60),
        ("Mora energy 500 ml", 2800, 3900, "Unidad", 12, 72),
    ],
    "Aseo": [
        ("Detergente en polvo 1 kg", 6200, 8200, "Kilogramo", 15, 90),
        ("Jabón de loza 500 ml", 2400, 3300, "Unidad", 18, 90),
        ("Cloro要求和 1 L", 1900, 2700, "Litro", 18, 90),
        ("Limpiador de pisos 1 L", 3900, 5200, "Litro", 12, 60),
        ("Papel higiénico 4 rollos", 4200, 5600, "Paquete", 18, 90),
        ("Jabón de manos 300 ml", 3100, 4200, "Unidad", 12, 72),
        ("Suavizante 1 L", 5600, 7400, "Litro", 8, 40),
        ("Esponjas 3 u", 1800, 2600, "Paquete", 15, 90),
    ],
    "Snacks": [
        ("Papas fritas 100 g", 1500, 2200, "Paquete", 24, 120),
        ("Galletas de avena 6 u", 1700, 2400, "Paquete", 24, 120),
        ("Chocolate en barra 60 g", 1900, 2700, "Unidad", 30, 180),
        ("Maní salado 200 g", 2600, 3500, "Paquete", 12, 60),
        ("Chocolatina 50 g", 1200, 1800, "Unidad", 30, 150),
        ("Tostadas 120 g", 2100, 2900, "Paquete", 18, 90),
        ("Chicles 15 u", 1400, 2100, "Paquete", 18, 90),
        ("Galletasetas 120 g", 1600, 2300, "Paquete", 18, 90),
    ],
    "Aseo Personal": [
        ("Jabón de baño 120 g", 2200, 3100, "Unidad", 18, 90),
        ("Crema dental 90 g", 3400, 4600, "Unidad", 12, 72),
        ("Shampoo 350 ml", 8900, 11500, "Unidad", 6, 36),
        ("Desodorante en aerosol 150 ml", 7200, 9500, "Unidad", 6, 36),
        ("Pañales para adulto 10 u", 14500, 18900, "Paquete", 6, 36),
        ("Toalla facial 100 u", 6400, 8300, "Paquete", 8, 40),
    ],
}

CAT_SUPERMERCADO = {
    "Frescos": [
        ("Arroz Diana 500 g", 1800, 2400, "Paquete", 30, 300),
        ("Leche entera 1 L", 3400, 4400, "Litro", 40, 250),
        ("Huevos AA 30 u", 12500, 15900, "Caja", 8, 40),
        ("Polio entero 1 kg", 11500, 14900, "Kilogramo", 15, 80),
        ("Carne de res molida 500 g", 7900, 10500, "Paquete", 15, 80),
        ("Tomate larga vida 1 kg", 3400, 4600, "Kilogramo", 20, 120),
        ("Papa kinematics 1 kg", 2800, 3800, "Kilogramo", 25, 150),
        ("Cebolla 1 kg", 2600, 3500, "Kilogramo", 25, 150),
    ],
    "Abarrotes": [
        ("Aceite de girasol 1 L", 7800, 9500, "Litro", 18, 90),
        ("Azúcar Morena 1 kg", 3200, 4100, "Kilogramo", 25, 150),
        ("Harina de trigo 1 kg", 2700, 3500, "Kilogramo", 25, 150),
        ("Pasta spaghetti 500 g", 2600, 3400, "Paquete", 20, 120),
        ("Atún en lata 170 g", 3900, 5200, "Unidad", 30, 180),
        ("Salsa de tomate 500 g", 2900, 3800, "Unidad", 20, 120),
        ("Café molido 250 g", 8900, 11500, "Paquete", 12, 72),
    ],
    "Bebidas": [
        ("Gaseosa cola 1.5 L", 3500, 4800, "Unidad", 30, 180),
        ("Agua en bolsa 500 ml", 900, 1400, "Unidad", 60, 360),
        ("Jugo de naranja 1 L", 3100, 4200, "Litro", 20, 120),
        ("Bebida isotónica 500 ml", 2100, 3100, "Unidad", 20, 120),
    ],
    "Limpieza": [
        ("Detergente en polvo 1 kg", 6200, 8200, "Kilogramo", 18, 108),
        ("Jabón de loza 500 ml", 2400, 3300, "Unidad", 20, 120),
        ("Papel higiénico 4 rollos", 4200, 5600, "Paquete", 20, 120),
        ("Suavizante 1 L", 5600, 7400, "Litro", 10, 48),
    ],
    "Congelados": [
        ("Pizza congelada 450 g", 6400, 8500, "Unidad", 10, 48),
        ("Papa prefrita congelada 1 kg", 3900, 5200, "Kilogramo", 12, 60),
        ("Helado 1 L", 8900, 11500, "Litro", 8, 40),
    ],
}

CAT_VETERINARIA = {
    "Alimentos": [
        ("Alimento perros adultos 3 kg", 32000, 42000, "Paquete", 8, 40),
        ("Alimento gatos adultos 2 kg", 28500, 37000, "Paquete", 8, 40),
        ("Alimento cachorro 1.5 kg", 24500, 32000, "Paquete", 8, 40),
        ("Alimento gatoselos 500 g", 3800, 5200, "Paquete", 15, 72),
        ("Comida húmeda perro 100 g", 1200, 1800, "Unidad", 30, 150),
        ("Comida húmeda gato 85 g", 1100, 1700, "Unidad", 30, 150),
    ],
    "Farmacia": [
        ("Antiparasitario 10 tabs", 18500, 24000, "Unidad", 6, 30),
        ("Desparasitante líquido 10 ml", 12000, 15800, "Unidad", 6, 36),
        ("Vitaminas perros 60 tabs", 21500, 28000, "Caja", 5, 24),
        ("Shampoo medicinal 250 ml", 16800, 22000, "Unidad", 6, 30),
        ("Antiinflamatorio 12 tabs", 24500, 31500, "Caja", 5, 24),
    ],
    "Accesorios": [
        ("Comedero plástico 600 ml", 6900, 9200, "Unidad", 8, 40),
        ("Bebedero fuente 2 L", 18500, 24000, "Unidad", 5, 24),
        ("Correa 1.5 m", 8900, 12000, "Unidad", 8, 40),
        ("Collar acolchado M", 9500, 12900, "Unidad", 8, 40),
        ("Rascador para gatos", 14200, 18900, "Unidad", 5, 24),
        ("Cama para perro M", 32000, 42000, "Unidad", 4, 20),
    ],
    "Higiene": [
        ("Desodorante para perro 120 ml", 11500, 15200, "Unidad", 6, 30),
        ("Toallas deCET 10 u", 7400, 9800, "Paquete", 8, 40),
        ("Guantes mediums 50 u", 8900, 11800, "Paquete", 8, 40),
    ],
}

NEGOCIOS = [
    {
        "id": 1, "nit": "900123456-1", "nombre": "Comercializadora El Progreso",
        "razon": "Comercializadora El Progreso S.A.S.", "tipo": 1,
        "dir": "Calle 10 # 4-25", "ciudad": "Cúcuta", "tel": "607 5712345",
        "correo": "admin@elprogreso.co", "dominio": "elprogreso.co",
        "categorias": CAT_TIENDA, "n_productos": 180,
    },
    {
        "id": 2, "nit": "901234567-2", "nombre": "Supermercados La Naturaleza",
        "razon": "Supermercados La Naturaleza S.A.S.", "tipo": 2,
        "dir": "Av. 5 # 12-40", "ciudad": "Bucaramanga", "tel": "607 5934567",
        "correo": "admin@lanaturaleza.co", "dominio": "lanaturaleza.co",
        "categorias": CAT_SUPERMERCADO, "n_productos": 170,
    },
    {
        "id": 3, "nit": "902345678-3", "nombre": "Clínica Veterinaria Vida Animal",
        "razon": "Clínica Veterinaria Vida Animal S.A.S.", "tipo": 3,
        "dir": "Cra. 8 # 3-18", "ciudad": "Pamplona", "tel": "607 5823456",
        "correo": "admin@vidaanimal.co", "dominio": "vidaanimal.co",
        "categorias": CAT_VETERINARIA, "n_productos": 150,
    },
]

# Productos taken literally from the prototype (Workshop No. 9) for store 1
HERO = [
    ("Arroz Diana 500 g", "ARR-001", "Alimentos", "Distribuidora Andina S.A.S.",
     1800, 2400, 120, 24, 200, "Paquete", "ALIMENTOS"),
    ("Aceite de girasol 1 L", "ACE-002", "Alimentos", "Alimentos del Norte",
     7800, 9500, 18, 12, 60, "Litro", "ALIMENTOS"),
    ("Gaseosa cola 1.5 L", "GAS-003", "Bebidas", "Bebidas Nacionales",
     3500, 4800, 0, 24, 120, "Unidad", "BEBIDAS"),
    ("Detergente en polvo 1 kg", "DET-004", "Aseo", "Aseo Total Ltda.",
     6200, 8200, 45, 15, 90, "Kilogramo", "ASEO"),
    ("Papas fritas 100 g", "SNK-005", "Snacks", "Bebidas Nacionales",
     1500, 2200, 60, 24, 120, "Paquete", "SNACKS"),
]

SUPER_NOMBRES = [
    ("Distribuidora Andina S.A.S.", "900123456-1", "Cúcuta", "ventas@andina.co", "607 5712345", "NIT", "900"),
    ("Alimentos del Norte", "901234567-2", "Pamplona", "info@alinorte.co", "607 5823456", "NIT", "901"),
    ("Aseo Total Ltda.", "800345678-3", "Bucaramanga", "pedidos@aseototal.co", "607 5934567", "NIT", "800"),
    ("Bebidas Nacionales", "890456789-4", "Bogotá", "comercial@bebnal.co", "601 3045678", "NIT", "890"),
    ("Distribuidora El Valle S.A.S.", "901888111-5", "Cúcuta", "contacto@elvalle.co", "607 5001122", "NIT", "901"),
    ("Insumosveterinarios del Norte", "902444555-6", "Pamplona", "ventas@insvetnorte.co", "607 5553344", "NIT", "902"),
    ("Lácteos La Pradera", "903111222-7", "Bucaramanga", "pedidos@lapradera.co", "607 4445566", "NIT", "903"),
    ("Distribuciones Coffee", "904222333-8", "Bogotá", "info@distcoffee.co", "601 3214567", "NIT", "904"),
]

ALMACENES = [
    ("Bodega Principal", "BOD-01", "Calle 10 # 4-25", "Marta Rojas"),
    ("Sala de Ventas", "BOD-02", "Calle 10 # 4-25, local 1", "Juan Díaz"),
    ("Depósito Norte", "BOD-03", "Av. 5 # 12-40", "Pedro Ruiz"),
]

PERSONAS = {
    "ADMINISTRADOR": ("Carlos Pérez", "admin"),
    "ENCARGADO_INVENTARIO": ("Marta Rojas", "encargado"),
    "OPERADOR": ("Pedro Ruiz", "operador"),
    "VENDEDOR_CAJERO": ("Juan Díaz", "vendedor"),
    "AUDITOR_CONSULTA": ("Ana Salcedo", "auditor"),
}

# =============================================================================
# 3. GENERACIÓN
# =============================================================================

w("-- =============================================================================")
w("-- Inventory Manager · datos de prueba")
w(f"-- Generado por db/scripts/generar_seed.py el {date.today()}")
w(f"-- Contraseña de todos los usuarios: {PASSWORD}")
w("-- IMPORTANTE: datos completamente ficticios (protección de datos, Ley 1581 de 2012)")
w("-- =============================================================================")
w("")
w("-- La base de datos debe estar seleccionada antes de cargar este archivo.")
w("")
w("SET NAMES utf8mb4;")
w("SET time_zone = '-05:00';")
w("")
w("SET FOREIGN_KEY_CHECKS = 0;")
w("TRUNCATE TABLE notificacion_lectura;")
w("TRUNCATE TABLE notificacion;")
w("TRUNCATE TABLE bitacora_actividad;")
w("TRUNCATE TABLE recuperacion_contrasena;")
w("TRUNCATE TABLE existencia;")
w("TRUNCATE TABLE movimiento_detalle;")
w("TRUNCATE TABLE movimiento;")
w("TRUNCATE TABLE sesion;")
w("TRUNCATE TABLE producto;")
w("TRUNCATE TABLE proveedor;")
w("TRUNCATE TABLE almacen;")
w("TRUNCATE TABLE categoria;")
w("TRUNCATE TABLE usuario_negocio;")
w("TRUNCATE TABLE rol_permiso;")
w("TRUNCATE TABLE rol;")
w("TRUNCATE TABLE usuario;")
w("TRUNCATE TABLE negocio;")
w("TRUNCATE TABLE tipo_negocio;")
w("TRUNCATE TABLE unidad_medida;")
w("TRUNCATE TABLE motivo_movimiento;")
w("TRUNCATE TABLE permiso;")
w("SET FOREIGN_KEY_CHECKS = 1;")
w("")

def bloque(titulo):
    w("")
    w("-- " + "-" * 75)
    w(f"-- {titulo}")
    w("-- " + "-" * 75)

# --- catálogos ---
bloque("Catálogos")
w("INSERT INTO tipo_negocio (id, nombre, descripcion) VALUES")
w(",\n".join(f"  ({i}, {q(n)}, {q(d)})" for i, n, d in TIPOS_NEGOCIO) + ";")

w("INSERT INTO unidad_medida (id, nombre, abreviatura) VALUES")
w(",\n".join(f"  ({i}, {q(n)}, {q(a)})" for i, n, a in UNIDADES) + ";")

w("INSERT INTO motivo_movimiento (id, tipo, nombre, requiere_observacion) VALUES")
w(",\n".join(f"  ({i}, {q(t)}, {q(n)}, {r})" for i, t, n, r in MOTIVOS) + ";")

w("INSERT INTO permiso (id, modulo, accion, descripcion) VALUES")
w(",\n".join(f"  ({i + 1}, {q(m)}, {q(a)}, {q(d)})"
             for i, (m, a, d) in enumerate(PERMISOS)) + ";")

perm_id = {(m, a): i + 1 for i, (m, a, _) in enumerate(PERMISOS)}

# --- roles predeterminados ---
bloque("Roles predeterminados y su matriz de permisos (SRS §4.2)")
w("INSERT INTO rol (id, negocio_id, nombre, descripcion, es_predeterminado) VALUES")
w(",\n".join(f"  ({i}, NULL, {q(n)}, {q(d)}, 1)" for i, n, d in ROLES) + ";")

rp = []
for rid, (_def_id, nombre, _desc) in enumerate(ROLES, start=1):
    for item in MATRIZ_ROLES[nombre]:
        m, a = item.split(":")
        rp.append((rid, perm_id[(m, a)]))
w("INSERT INTO rol_permiso (rol_id, permiso_id) VALUES")
w(",\n".join(f"  ({r}, {p})" for r, p in rp) + ";")

# --- negocios, usuarios, almacenes ---
bloque("Negocios, usuarios, almacenes, categorías y proveedores")
usuarios = []          # (id, nombre, apellidos, correo)
usuario_negocio = []   # (usuario_id, negocio_id, rol_id, fecha)
almacenes_glob = []    # (id, negocio_id, nombre, codigo, dir, responsable_id)
categorias_glob = []   # (id, negocio_id, nombre, descripcion)
proveedores_glob = []  # (id, negocio_id, tipo, numero, razon, contacto, tel, correo, ciudad)
productos_glob = []    # dict
uid = 1
cat_id = 1
prov_id = 1
alm_id = 1
prod_id = 1

for neg in NEGOCIOS:
    nid = neg["id"]
    w("")
    w(f"-- Negocio {nid}: {neg['nombre']}")
    w(f"INSERT INTO negocio (id, nit, nombre_comercial, razon_social, tipo_negocio_id, descripcion,")
    w(f"                       telefono, correo, direccion, ciudad, logo, consecutivo_movimiento,")
    w(f"                       alerta_stock_bajo, resumen_semanal, estado) VALUES")
    w(f"  ({nid}, {q(neg['nit'])}, {q(neg['nombre'])}, {q(neg['razon'])}, {neg['tipo']},")
    w(f"   {q(neg['nombre'] + ' · ' + neg['ciudad'])}, {q(neg['tel'])}, {q(neg['correo'])},")
    w(f"   {q(neg['dir'])}, {q(neg['ciudad'])}, NULL, 0, 1, 1, 'ACTIVO');")

    # usuarios del negocio (uno por rol) + un usuario multi-negocio (RN-04)
    neg_usuarios = []
    for rol_id, rol_nombre, _desc in ROLES:
        nombre_completo, alias = PERSONAS[rol_nombre]
        partes = nombre_completo.split(" ")
        correo = f"{alias}@{neg['dominio']}"
        usuarios.append((uid, partes[0], " ".join(partes[1:]), correo))
        usuario_negocio.append((uid, nid, rol_id, FECHA_CARGA + timedelta(days=rol_id * 5)))
        neg_usuarios.append((uid, rol_id, nombre_completo))
        uid += 1

    # almacenes (3 por negocio; el tercero queda INACTIVO como en el prototipo)
    neg_alm = []
    for i, (nombre, codigo, dir, resp) in enumerate(ALMACENES):
        resp_id = next((u for u, _, nm in neg_usuarios if nm == resp), neg_usuarios[0][0])
        estado = "INACTIVO" if i == 2 else "ACTIVO"
        almacenes_glob.append((alm_id, nid, nombre, codigo, dir, resp_id, estado))
        neg_alm.append((alm_id, nombre, estado))
        alm_id += 1

    # categorías
    neg_cat = []
    descripciones = {
        "Alimentos": "Víveres y granos", "Bebidas": "Gaseosas, jugos y agua",
        "Aseo": "Productos de limpieza del hogar", "Snacks": "Pasabocas y dulces",
        "Aseo Personal": "Cuidado personal", "Frescos": "Productos refrigerados",
        "Abarrotes": "Despensa y granos", "Limpieza": "Aseo del hogar",
        "Congelados": "Productos congelados", "Farmacia": "Medicamentos y antiparasitarios",
        "Accesorios": "Accesorios para mascotas", "Higiene": "Higiene y cuidado",
    }
    for cname in neg["categorias"]:
        categorias_glob.append((cat_id, nid, cname, descripciones.get(cname, cname)))
        neg_cat.append((cat_id, cname))
        cat_id += 1

    # proveedores
    neg_prov = []
    for i in range(6):
        nombre, num, ciudad, correo, tel, tipo, prefijo = SUPER_NOMBRES[(nid - 1 + i) % len(SUPER_NOMBRES)]
        num_negocio = f"{prefijo}{nid}{i:02d}-{nid}"
        proveedores_glob.append((prov_id, nid, tipo, num_negocio, nombre,
                                  nombre.split(" S.A.S.")[0], tel, correo, ciudad,
                                  "INACTIVO" if i == 5 else "ACTIVO"))
        neg_prov.append((prov_id, nombre))
        prov_id += 1

    # productos: los 5 del prototipo (solo tienda) + el resto del catálogo
    neg_prod = []
    usados = set()
    heroes = HERO if nid == 1 else []
    for h in heroes:
        nombre, sku, cat, prov_nombre, pc, pv, _stock, smin, smax, unidad, _cat = h
        cid = next(c for c, n in neg_cat if n == cat)
        pid = next(p for p, n in neg_prov if n == prov_nombre)
        uid_med = next(u for u, n, a in UNIDADES if n == unidad)
        productos_glob.append({
            "id": prod_id, "negocio": nid, "nombre": nombre, "sku": sku,
            "cat": cid, "prov": pid, "unidad": uid_med,
            "pcompra": pc, "pventa": pv, "smin": smin, "smax": smax,
        })
        neg_prod.append(prod_id)
        usados.add((cat, nombre))
        prod_id += 1

    for cname, items in neg["categorias"].items():
        cid = next(c for c, n in neg_cat if n == cname)
        for nombre, pc, pv, unidad, smin, smax in items:
            if (cname, nombre) in usados:
                continue
            if len(neg_prod) >= neg["n_productos"]:
                break
            pid = random.choice(neg_prov)[0]
            uid_med = next(u for u, n, a in UNIDADES if n == unidad)
            sigla = "".join(p[0] for p in cname.split()[:2]).upper()[:3]
            sku = f"{sigla}-{prod_id:04d}"
            productos_glob.append({
                "id": prod_id, "negocio": nid, "nombre": nombre, "sku": sku,
                "cat": cid, "prov": pid, "unidad": uid_med,
                "pcompra": pc, "pventa": pv, "smin": smin, "smax": smax,
            })
            neg_prod.append(prod_id)
            usados.add((cname, nombre))
            prod_id += 1
    # completar con variantes si el catálogo no alcanzó el objetivo
    while len(neg_prod) < neg["n_productos"]:
        base = random.choice(list(neg["categorias"].items()))[1]
        nombre, pc, pv, unidad, smin, smax = random.choice(base)
        variante = random.choice(["500 g", "1 kg", "1.5 L", "2 L", "250 g", "12 u", "25 u"])
        nombre_v = f"{nombre} {variante}"
        if any(p["nombre"] == nombre_v for p in productos_glob if p["negocio"] == nid):
            continue
        cid = random.choice(neg_cat)[0]
        pid = random.choice(neg_prov)[0]
        uid_med = next(u for u, n, a in UNIDADES if n == unidad)
        sigla = "".join(p[0] for p in random.choice(list(neg["categorias"].keys())).split()[:2]).upper()[:3]
        productos_glob.append({
            "id": prod_id, "negocio": nid, "nombre": nombre_v, "sku": f"{sigla}-{prod_id:04d}",
            "cat": cid, "prov": pid, "unidad": uid_med,
            "pcompra": pc, "pventa": pv, "smin": smin, "smax": smax,
        })
        neg_prod.append(prod_id)
        prod_id += 1

    neg["_prod"] = neg_prod
    neg["_alm"] = neg_alm
    neg["_cat"] = neg_cat
    neg["_usuarios"] = neg_usuarios

# usuario multi-negocio (demuestra RN-04: mismo usuario, rol distinto en cada negocio)
multi_uid = uid
usuarios.append((multi_uid, "Andrés", "Molina", "andres@multinegocio.co"))
usuario_negocio.append((multi_uid, 1, 1, FECHA_CARGA))           # Administrador en el negocio 1
usuario_negocio.append((multi_uid, 2, 5, FECHA_CARGA + timedelta(days=20)))      # Auditor en el negocio 2
usuario_negocio.append((multi_uid, 3, 5, FECHA_CARGA + timedelta(days=40)))     # Auditor en el negocio 3
uid += 1

# hashes bcrypt: uno por usuario
pw_hashes = {}
for _, _, _, correo in usuarios:
    if correo not in pw_hashes:
        pw_hashes[correo] = hash_pw(PASSWORD)

bloque("Usuarios")
w("INSERT INTO usuario (id, nombre, apellidos, correo, telefono, hash_contrasena,")
w("                      intentos_fallidos, bloqueado_hasta, estado, ultimo_acceso) VALUES")
vals = []
for i, (_uid, n, ap, correo) in enumerate(usuarios):
    vals.append(f"  ({_uid}, {q(n)}, {q(ap)}, {q(correo)}, {q('300 000 000' + str(i).zfill(2))}, "
                f"{q(pw_hashes[correo])}, 0, NULL, 'ACTIVO', {q(str(FECHA_FIN - timedelta(days=1)) + ' 08:15:00')})")
w(",\n".join(vals) + ";")

bloque("Usuarios por negocio y rol (RN-04)")
w("INSERT INTO usuario_negocio (usuario_id, negocio_id, rol_id, fecha_vinculacion, estado) VALUES")
w(",\n".join(f"  ({u}, {n}, {r}, {q(f)}, 'ACTIVO')" for u, n, r, f in usuario_negocio) + ";")

bloque("Almacenes")
w("INSERT INTO almacen (id, negocio_id, nombre, codigo, descripcion, direccion, responsable_id, estado) VALUES")
w(",\n".join(f"  ({i}, {n}, {q(nom)}, {q(cod)}, NULL, {q(dir)}, {resp}, {q(est)})"
             for i, n, nom, cod, dir, resp, est in almacenes_glob) + ";")

bloque("Categorías")
w("INSERT INTO categoria (id, negocio_id, nombre, descripcion, estado) VALUES")
w(",\n".join(f"  ({i}, {n}, {q(nom)}, {q(desc)}, 'ACTIVO')"
             for i, n, nom, desc in categorias_glob) + ";")

bloque("Proveedores")
w("INSERT INTO proveedor (id, negocio_id, tipo_identificacion, numero_identificacion, razon_social,")
w("                        nombre_contacto, telefono, correo, direccion, ciudad, estado) VALUES")
w(",\n".join(f"  ({i}, {n}, {q(t)}, {q(num)}, {q(razon)}, {q(cont)}, {q(tel)}, {q(correo)},"
             f" {q('Calle 1 # 2-3')}, {q(ciudad)}, {q(est)})"
             for i, n, t, num, razon, cont, tel, correo, ciudad, est in proveedores_glob) + ";")

bloque("Productos")
w("INSERT INTO producto (id, negocio_id, nombre, sku, codigo_barras, descripcion, categoria_id,")
w("                      proveedor_id, unidad_medida_id, precio_compra, precio_venta,")
w("                      stock_minimo, stock_maximo, estado) VALUES")
vals = []
for p in productos_glob:
    vals.append(f"  ({p['id']}, {p['negocio']}, {q(p['nombre'])}, {q(p['sku'])},"
                f" {q('750' + str(p['id']).zfill(10))}, NULL, {p['cat']}, {p['prov']}, {p['unidad']},"
                f" {p['pcompra']:.2f}, {p['pventa']:.2f}, {p['smin']}, {p['smax']}, 'ACTIVO')")
w(",\n".join(vals) + ";")

# =============================================================================
# 4. MOVIMIENTOS · 6 MESES DE HISTORIAL
# =============================================================================
bloque("Movimientos, detalle y existencias (histórico de 6 meses)")

mov_rows = []
det_rows = []
exi = {}      # (producto_id, almacen_id) -> cantidad
mov_seq = {}  # negocio -> consecutivo
mov_global = 0

# Los 5 productos del prototipo arrancan con existencias objetivo (paridad con la maqueta)
objetivos = {p["id"]: 0 for p in productos_glob}
hero_por_negocio = {}
for h in HERO:
    pid = next(p["id"] for p in productos_glob if p["nombre"] == h[0] and p["negocio"] == 1)
    hero_por_negocio[pid] = h[6]   # stock final del prototipo

for neg in NEGOCIOS:
    nid = neg["id"]
    prod_ids = neg["_prod"]
    alm_ids = [a for a, _, est in neg["_alm"] if est == "ACTIVO"]
    usuarios_negocio = [u for u, _, _ in neg["_usuarios"]]
    n = 0

    # entradas iniciales (mínimo y máximo) para que ningún producto arranque en negativo
    for pid in prod_ids:
        p = next(x for x in productos_glob if x["id"] == pid)
        objetivo = hero_por_negocio.get(pid, random.randint(p["smin"], min(p["smax"], p["smin"] + 40)))
        if objetivo <= 0:
            objetivo = random.randint(1, 20)
        almacen = random.choice(alm_ids)
        if pid in hero_por_negocio:
            # los productos de la maqueta se mantienen en un solo almacén
            almacen = alm_ids[0]
        exi[(pid, almacen)] = objetivo
        cantidad = objetivo
        n += 1
        mov_global += 1
        numero = f"MOV-{n:04d}"
        # la carga inicial se reparte en dos semanas para que la gráfica de
        # entradas y salidas (RF-09) no tenga un pico artificial
        fecha_carga = FECHA_CARGA + timedelta(days=(pid - 1) % 50)
        mov_rows.append((mov_global, nid, numero, "ENTRADA", "COMPLETADO",
                         fecha_carga, p["prov"], usuarios_negocio[1], "Carga inicial de inventario"))
        det_rows.append((mov_global, nid, pid, almacen, cantidad, p["pcompra"], None, 1))
        mov_seq[nid] = n

    # 6 meses de operación diaria
    dia = FECHA_INICIO
    while dia <= FECHA_FIN:
        # entradas de reposición (2 o 3 veces por semana)
        if dia.weekday() in (0, 3, 5):
            for _ in range(random.randint(1, 3)):
                pid = random.choice(prod_ids)
                p = next(x for x in productos_glob if x["id"] == pid)
                almacen = alm_ids[0] if pid in hero_por_negocio else random.choice(alm_ids)
                cantidad = random.randint(10, 60)
                n += 1
                mov_global += 1
                numero = f"MOV-{n:04d}"
                mov_rows.append((mov_global, nid, numero, "ENTRADA", "COMPLETADO", dia,
                                 p["prov"], random.choice(usuarios_negocio[:2]),
                                 "Recepción de mercancía del proveedor"))
                det_rows.append((mov_global, nid, pid, almacen, cantidad, p["pcompra"], None, 1))
                exi[(pid, almacen)] = exi.get((pid, almacen), 0) + cantidad
        # salidas por venta (todos los días)
        for _ in range(random.randint(2, 6)):
            pid = random.choice(prod_ids)
            almacen = alm_ids[0] if pid in hero_por_negocio else random.choice(alm_ids)
            disponible = exi.get((pid, almacen), 0)
            if disponible <= 2:
                continue
            cantidad = random.randint(1, min(disponible, 25))
            p = next(x for x in productos_glob if x["id"] == pid)
            n += 1
            mov_global += 1
            numero = f"MOV-{n:04d}"
            mov_rows.append((mov_global, nid, numero, "SALIDA", "COMPLETADO", dia,
                             None, random.choice(usuarios_negocio), "Venta de mostrador"))
            det_rows.append((mov_global, nid, pid, almacen, cantidad, None, None, 1))
            exi[(pid, almacen)] = disponible - cantidad
        # ajustes ocasionales (conteo físico)
        if dia.weekday() == 6 and random.random() < 0.45:
            pid = random.choice(prod_ids)
            almacen = alm_ids[0] if pid in hero_por_negocio else random.choice(alm_ids)
            actual = exi.get((pid, almacen), 0)
            cantidad = random.randint(1, 5)
            signo = 1 if random.random() < 0.6 else -1
            if signo < 0 and actual < cantidad:
                continue
            n += 1
            mov_global += 1
            numero = f"MOV-{n:04d}"
            mov_rows.append((mov_global, nid, numero, "AJUSTE", "COMPLETADO", dia,
                             None, usuarios_negocio[1], "Conteo físico de inventario"))
            det_rows.append((mov_global, nid, pid, almacen, cantidad, None, actual, signo))
            exi[(pid, almacen)] = actual + (cantidad if signo > 0 else -cantidad)
        dia += timedelta(days=1)
    # el consecutivo real del negocio (RF-35)
    mov_seq[nid] = n

# re-asignar el stock final de los 5 productos del prototipo
for pid, objetivo in hero_por_negocio.items():
    claves = sorted(k for k in exi if k[0] == pid)
    if not claves:
        continue
    k = claves[0]
    anterior = exi[k]
    diferencia = objetivo - anterior
    if diferencia != 0:
        # el ajuste que cuadra con la maqueta queda registrado en el histórico
        mov_global += 1
        n = mov_seq[1] + 1
        mov_seq[1] = n
        mov_rows.append((mov_global, 1, f"MOV-{n:04d}", "AJUSTE", "COMPLETADO", FECHA_FIN - timedelta(days=2),
                         None, 2, "Ajuste de arranque (paridad con el prototipo del Taller 9)"))
        det_rows.append((mov_global, 1, pid, k[1], abs(diferencia), None, anterior,
                         1 if diferencia > 0 else -1))
    exi[k] = objetivo

w("INSERT INTO movimiento (id, negocio_id, numero, tipo, estado, fecha, proveedor_id, usuario_id,")
w("                         observaciones, costo_total, creado_en) VALUES")
vals = []
for (mid, nid, num, tipo, estado, f, prov, usr, obs), dets in zip(mov_rows, [[]] * len(mov_rows)):
    vals.append((mid, nid, num, tipo, estado, f, prov, usr, obs))
# costo total por movimiento
costo = {}
for (mid, nid, pid, alm, cant, cu, _ca, _sg) in det_rows:
    if cu:
        costo[mid] = costo.get(mid, 0) + cu * cant
valores = []
for (mid, nid, num, tipo, estado, f, prov, usr, obs) in vals:
    valores.append(f"  ({mid}, {nid}, {q(num)}, {q(tipo)}, {q(estado)}, {q(f)}, {q(prov)}, {usr},"
                   f" {q(obs)}, {costo.get(mid, 0):.2f}, {q(str(f) + ' 08:30:00')})")
w(",\n".join(valores) + ";")

# el consecutivo de cada negocio debe quedar en el ultimo numero usado: si no,
# la API generaria un MOV-0001 que ya existe (choque de llave unica)
maximo_por_negocio = {}
for mid, nid, numero, *_rest in mov_rows:
    if numero.endswith('-AN'):
        continue
    actual = maximo_por_negocio.get(nid, 0)
    maximo_por_negocio[nid] = max(actual, int(numero.split('-')[1]))
w("UPDATE negocio SET consecutivo_movimiento = CASE id")
for nid, maximo in sorted(maximo_por_negocio.items()):
    w(f"    WHEN {nid} THEN {maximo}")
w("    ELSE consecutivo_movimiento END;")

w("INSERT INTO movimiento_detalle (movimiento_id, negocio_id, producto_id, almacen_id,")
w("                                cantidad, costo_unitario, cantidad_anterior, signo) VALUES")
w(",\n".join(f"  ({m}, {n}, {p}, {a}, {c}, {q(cu)}, {q(ca)}, {sg})"
             for m, n, p, a, c, cu, ca, sg in det_rows) + ";")

w("INSERT INTO existencia (negocio_id, producto_id, almacen_id, cantidad_actual) VALUES")
prod_negocio = {pp["id"]: pp["negocio"] for pp in productos_glob}
w(",\n".join(f"  ({prod_negocio[p]}, {p}, {a}, {c})" for (p, a), c in sorted(exi.items())) + ";")

# --- notificaciones: stock bajo y agotado (RN-11) ---
bloque("Notificaciones de stock bajo y agotado (RN-11)")
notifs = []
nid_cont = 1
for neg in NEGOCIOS:
    n = neg["id"]
    for p in productos_glob:
        if p["negocio"] != n:
            continue
        total = sum(c for (pp, _a), c in exi.items() if pp == p["id"])
        if total == 0:
            notifs.append((nid_cont, n, "AGOTADO", p["id"], None,
                           f"{p['nombre']} está agotado", FECHA_FIN - timedelta(days=1)))
            nid_cont += 1
        elif total <= p["smin"]:
            notifs.append((nid_cont, n, "STOCK_BAJO", p["id"], None,
                           f"{p['nombre']} tiene stock bajo ({total} unidades)", FECHA_FIN - timedelta(days=1)))
            nid_cont += 1
w("INSERT INTO notificacion (id, negocio_id, tipo, producto_id, almacen_id, mensaje, creada_en) VALUES")
w(",\n".join(f"  ({i}, {n}, {q(t)}, {p}, {q(a)}, {q(m)}, {q(str(f) + ' 09:00:00')})"
             for i, n, t, p, a, m, f in notifs) + ";")

# --- bitácora ---
bloque("Bitácora de auditoría (RF-55, RNF-19)")
bits = []
# el movimiento que se cita en la bitácora debe ser del MISMO negocio (RNF-15)
primer_movimiento = {}
for mid, nid, *_rest in mov_rows:
    primer_movimiento.setdefault(nid, mid)
for neg in NEGOCIOS:
    n = neg["id"]
    usr = neg["_usuarios"][0][0]
    bits.append((n, usr, "CREAR", "NEGOCIO", n, "Alta del negocio y sus catálogos", FECHA_CARGA))
    for pid in neg["_prod"][:3]:
        bits.append((n, usr, "CREAR", "PRODUCTO", pid, "Registro de producto", FECHA_CARGA))
    bits.append((n, neg["_usuarios"][1][0], "MOVIMIENTO", "MOVIMIENTO", primer_movimiento[n],
                 "Registro de entrada de mercancía", FECHA_INICIO))
w("INSERT INTO bitacora_actividad (negocio_id, usuario_id, usuario_email, accion, entidad, entidad_id,")
w("                               descripcion, creada_en) VALUES")
vals = []
for i, (n, u, acc, ent, eid, desc, f) in enumerate(bits, start=1):
    correo = next(c for uid_, n_, ap_, c in usuarios if uid_ == u)
    vals.append(f"  ({n}, {u}, {q(correo)}, {q(acc)}, {q(ent)}, {eid}, {q(desc)}, {q(str(f) + ' 10:00:00')})")
w(",\n".join(vals) + ";")

# --- resumen ---
w("")
w("-- " + "=" * 75)
w(f"-- RESUMEN DEL CONJUNTO DE PRUEBA")
w(f"--   negocios: {len(NEGOCIOS)}")
w(f"--   usuarios: {len(usuarios)}")
w(f"--   roles predeterminados: {len(ROLES)}  ·  permisos: {len(PERMISOS)}")
w(f"--   productos: {len(productos_glob)}")
w(f"--   proveedores: {len(proveedores_glob)}  ·  categorías: {len(categorias_glob)}  ·  almacenes: {len(almacenes_glob)}")
w(f"--   movimientos: {len(mov_rows)}   detalle: {len(det_rows)}   existencias: {len(exi)}")
w(f"--   notificaciones: {len(notifs)}   bitácora: {len(bits)}")
w(f"--   contraseña única: {PASSWORD}")
w("-- " + "=" * 75)

os.makedirs(os.path.dirname(os.path.abspath(SALIDA)) or ".", exist_ok=True)
with open(SALIDA, "w", encoding="utf-8") as fh:
    fh.write("\n".join(out) + "\n")

print(f"OK  {SALIDA}")
print(f"    negocios {len(NEGOCIOS)} | usuarios {len(usuarios)} | productos {len(productos_glob)} | "
      f"movimientos {len(mov_rows)} | existencias {len(exi)} | notificaciones {len(notifs[:120])}")
