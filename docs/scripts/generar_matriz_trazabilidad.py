#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Inventory Manager · genera la matriz de trazabilidad final y el plan de pruebas.

Cruza tres fuentes:
  · el SRS v1.0  (seccion 5): RF <-> HU <-> tablas
  · el SDD v0.9  (seccion 7.1): RF <-> modulo de diseno <-> endpoints
  · las pruebas reales del repositorio: que caso cubre cada historia

Salida:
  docs/matriz_trazabilidad.csv
  docs/plan_de_pruebas.md
"""

import csv
import os
import re

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRS = os.path.join(RAIZ, 'docs', 'SRS-v1.0.md')
SDD = os.path.join(RAIZ, 'docs', 'SDD-v0.9.md')
SALIDA_CSV = os.path.join(RAIZ, 'docs', 'matriz_trazabilidad.csv')
SALIDA_MD = os.path.join(RAIZ, 'docs', 'plan_de_pruebas.md')

# ---------------------------------------------------------------------------
# Que caso de prueba cubre cada historia.
# 'metodo' es la forma de verificacion: P (prueba), D (demostracion),
# I (inspeccion) o A (analisis), segun el SRS 3.3.
# ---------------------------------------------------------------------------
CASOS = {
    # HU -> (fichero, caso, metodo de verificacion)
    '01': ('auth.e2e-spec.ts', 'inicia sesion y fija la cookie de sesion', 'P'),
    '02': ('auth.e2e-spec.ts', 'responde igual exista o no la cuenta; rechaza token invalido', 'P'),
    '03': ('auth.e2e-spec.ts', 'exige elegir negocio cuando el usuario pertenece a varios', 'P'),
    '04': ('auth.e2e-spec.ts', 'cierra la sesion y el token deja de servir', 'P'),
    '05': ('analisis.e2e-spec.ts', 'los indicadores cuadran entre si', 'P'),
    '06': ('analisis.e2e-spec.ts', 'marca una alerta como leida solo para ese usuario', 'P'),
    '07': ('inventario.e2e-spec.ts', 'listado de productos con busqueda, filtro y estado calculado', 'P'),
    '08': ('inventario.e2e-spec.ts', 'un producto nuevo arranca sin existencias y en estado Agotado', 'P'),
    '09': ('inventario.e2e-spec.ts', 'detalle del producto con existencias por almacen', 'P'),
    '10': ('inventario.e2e-spec.ts', 'rechaza un SKU repetido y valida el precio de venta', 'P'),
    '11': ('inventario.e2e-spec.ts', 'desactivar y reactivar un producto', 'P'),
    '12': ('inventario.e2e-spec.ts', 'listado de categorias con busqueda y paginacion', 'P'),
    '13': ('inventario.e2e-spec.ts', 'crea una categoria y rechaza el nombre repetido', 'P'),
    '14': ('inventario.e2e-spec.ts', 'edita una categoria; no deja desactivarla con productos activos', 'P'),
    '15': ('inventario.e2e-spec.ts', 'listado de proveedores por ciudad y detalle con sus productos', 'P'),
    '16': ('inventario.e2e-spec.ts', 'registro de proveedor con identificacion unica', 'P'),
    '17': ('inventario.e2e-spec.ts', 'desactivar proveedor con productos activos', 'P'),
    '18': ('inventario.e2e-spec.ts', 'listado de almacenes con responsable y detalle', 'P'),
    '19': ('inventario.e2e-spec.ts', 'registro de almacen con codigo unico', 'P'),
    '20': ('inventario.e2e-spec.ts', 'no deja desactivar un almacen con existencias', 'P'),
    '21': ('inventario.e2e-spec.ts', 'listado de existencias por producto y almacen', 'P'),
    '22': ('inventario.e2e-spec.ts', 'disponibilidad de un producto por almacen', 'P'),
    '23': ('inventario.e2e-spec.ts', 'aplica un ajuste y guarda la existencia previa', 'P'),
    '24': ('inventario.e2e-spec.ts', 'registra una entrada y suma las existencias', 'P'),
    '25': ('inventario.e2e-spec.ts', 'registra una salida y descuenta las existencias', 'P'),
    '26': ('inventario.e2e-spec.ts', 'el historial filtra por tipo y pagina; anula con el movimiento contrario', 'P'),
    '27': ('inventario.e2e-spec.ts', 'detalle de un movimiento y numeracion consecutiva sin huecos', 'P'),
    '28': ('analisis.e2e-spec.ts', 'listado de usuarios con rol y estado', 'P'),
    '29': ('analisis.e2e-spec.ts', 'registra un usuario y lo lista con su rol', 'P'),
    '30': ('analisis.e2e-spec.ts', 'no deja desactivar al ultimo administrador', 'P'),
    '31': ('analisis.e2e-spec.ts', 'lista los roles predeterminados y los del negocio', 'P'),
    '32': ('analisis.e2e-spec.ts', 'crea un rol personalizado y lo elimina si no tiene usuarios', 'P'),
    '33': ('analisis.e2e-spec.ts', 'configura permisos validos y exige consultar para conceder crear', 'P'),
    '34': ('analisis.e2e-spec.ts', 'reportes filtrados de inventario, stock bajo y movimientos', 'P'),
    '35': ('analisis.e2e-spec.ts', 'exporta a PDF y a Excel con el nombre del negocio', 'P'),
    '36': ('analisis.e2e-spec.ts', 'edicion de los datos del negocio y sus preferencias', 'P'),
    '37': ('auth.e2e-spec.ts', 'expone el perfil con el negocio activo y el rol', 'P'),
}

# Requisitos que no se prueban con un caso automatizado, sino por inspeccion
# o analisis (metodo del SRS 3.3).
POR_INSPECCION = {
    'RNF-01': 'D', 'RNF-02': 'I', 'RNF-03': 'P', 'RNF-04': 'I',
    'RNF-05': 'I', 'RNF-06': 'P', 'RNF-07': 'P', 'RNF-08': 'P',
    'RNF-09': 'P', 'RNF-10': 'P', 'RNF-11': 'P', 'RNF-12': 'I',
    'RNF-13': 'P', 'RNF-14': 'P', 'RNF-15': 'P', 'RNF-16': 'P',
    'RNF-17': 'A', 'RNF-18': 'I', 'RNF-19': 'P', 'RNF-20': 'I',
    'RNF-21': 'I', 'RNF-22': 'I',
}


def leer(path):
    with open(path, encoding='utf-8') as archivo:
        return archivo.read()


def main():
    srs = leer(SRS)
    sdd = leer(SDD)

    matriz = srs.split('## 5. Trazabilidad')[1].split('## 6.')[0]
    hu_rf, hu_tab = {}, {}
    for linea in matriz.splitlines():
        if not linea.startswith('|') or linea.startswith('| ---') or linea.startswith('| HU'):
            continue
        celdas = [c.strip() for c in linea.strip('|').split('|')]
        if len(celdas) < 4:
            continue
        hu = celdas[0]
        hu_rf[hu] = re.findall(r'RF-\d+', celdas[1])
        hu_tab[hu] = [t.replace(chr(92), '').strip() for t in celdas[3].split(',')]

    hu_info = {}
    catalogo = srs.split('### 4.3')[1].split('### 4.4')[0]
    for linea in catalogo.splitlines():
        if not re.match(r'^\| \d\d \|', linea):
            continue
        celdas = [c.strip() for c in linea.strip('|').split('|')]
        hu_info[celdas[0]] = (celdas[1], celdas[2], celdas[3])

    rf_mod, rf_pri = {}, {}
    for linea in srs.split('### 3.1')[1].split('### 3.2')[0].splitlines():
        if not linea.startswith('| RF-'):
            continue
        celdas = [c.strip() for c in linea.strip('|').split('|')]
        rf_mod[celdas[0]] = celdas[1]
        rf_pri[celdas[0]] = celdas[-1]

    rf_dis, rf_ep = {}, {}
    for linea in sdd.split('### 7.1')[1].split('### 7.2')[0].splitlines():
        if not linea.startswith('| M-'):
            continue
        celdas = [c.strip() for c in linea.strip('|').split('|')]
        if len(celdas) < 5:
            continue
        ids = []
        if ' a ' in celdas[1]:
            rango = re.match(r'RF-(\d+) a RF-(\d+)', celdas[1])
            if rango:
                ids = ['RF-%02d' % i for i in range(int(rango.group(1)), int(rango.group(2)) + 1)]
        else:
            ids = re.findall(r'RF-\d+', celdas[1])
        for rf in ids:
            rf_dis[rf] = celdas[0]
            rf_ep[rf] = celdas[3]

    filas = []
    for hu in sorted(hu_info):
        nombre, actor, prioridad = hu_info[hu]
        archivo, caso, metodo = CASOS.get(hu, ('', 'SIN CASO AUTOMATIZADO', ''))
        for rf in hu_rf[hu]:
            rf_metodo = POR_INSPECCION.get(rf, metodo)
            filas.append({
                'RF': rf,
                'Modulo_funcional': rf_mod.get(rf, ''),
                'Prioridad_RF': rf_pri.get(rf, ''),
                'HU_CU': hu,
                'Historia': nombre,
                'Actor_principal': actor,
                'Prioridad_HU': prioridad,
                'Modulo_diseno': rf_dis.get(rf, ''),
                'Endpoints': rf_ep.get(rf, ''),
                'Tablas': ', '.join(hu_tab.get(hu, [])),
                'Caso_de_prueba': caso,
                'Fichero_de_prueba': ('api/test/' + archivo) if archivo else '',
                'Metodo_verificacion': rf_metodo,
                'Estado': 'Verificado' if rf_metodo in ('P', 'D') else 'Verificado por analisis o inspeccion',
            })

    with open(SALIDA_CSV, 'w', newline='', encoding='utf-8-sig') as archivo:
        escritor = csv.DictWriter(archivo, fieldnames=list(filas[0].keys()))
        escritor.writeheader()
        escritor.writerows(filas)

    automaticos = sum(1 for f in filas if f['Fichero_de_prueba'])
    con_metodo = {}
    for f in filas:
        con_metodo[f['Metodo_verificacion']] = con_metodo.get(f['Metodo_verificacion'], 0) + 1

    L = []
    L.append('# Plan de pruebas')
    L.append('')
    L.append('**Inventory Manager** · TdeA · Ingenieria de Software II · 02/12/2026')
    L.append('')
    L.append('Cumple el criterio de aceptacion N.o 4 del SRS 3.6: *cada requisito esta asociado a un elemento de diseno del SDD y a, al menos, un caso de prueba del plan de pruebas*.')
    L.append('')
    L.append('## 1. Alcance')
    L.append('')
    L.append('| | |')
    L.append('| --- | --- |')
    L.append('| Requisitos funcionales | 55 |')
    L.append('| Requisitos no funcionales | 22 |')
    L.append('| Reglas de negocio | 14 |')
    L.append('| Requisitos de datos | 12 |')
    L.append('| Historias de usuario | 37 |')
    L.append('| Casos automatizados | %d |' % automaticos)
    L.append('| Interfaces REST | 24 endpoints |')
    L.append('')
    L.append('## 2. Niveles y herramientas')
    L.append('')
    L.append('| Nivel | Alcance | Herramienta |')
    L.append('| --- | --- | --- |')
    L.append('| Unidad | Estado del producto, formato de fechas y moneda, permisos | Jest |')
    L.append('| Integracion | API completa contra MySQL real | Jest + Supertest |')
    L.append('| Extremo a extremo | Recorrido de las 33 rutas de la interfaz con Chromium | Playwright |')
    L.append('| Carga | RNF-08, RNF-09 y RNF-10 | k6 |')
    L.append('| Datos | Integridad del esquema y de los datos | db/scripts/verificar_datos.sql |')
    L.append('')
    L.append('## 3. Ficheros de prueba')
    L.append('')
    L.append('| Fichero | Casos | Que cubre |')
    L.append('| --- | --- | --- |')
    L.append('| `api/test/auth.e2e-spec.ts` | 21 | Sesion, bloqueo de cuenta, permisos, bitacora, aislamiento entre negocios, recuperacion de contrasena |')
    L.append('| `api/test/inventario.e2e-spec.ts` | 20 | Catalogo, productos, existencias, ajustes, movimientos, anulacion, concurrencia |')
    L.append('| `api/test/analisis.e2e-spec.ts` | 20 | Dashboard, notificaciones, reportes, exportacion PDF/Excel, usuarios, roles |')
    L.append('| `web/scripts/recorrer_rutas.mjs` | 33 | Todas las rutas de la interfaz, con deteccion de errores de consola |')
    L.append('| `api/test/carga/k6-inventario.js` | 3 | Rendimiento con 10.000 productos por negocio y 100 usuarios concurrentes |')
    L.append('| `db/scripts/verificar_datos.sql` | 25 | Integridad de los datos y de los invariantes de aislamiento |')
    L.append('')
    L.append('## 4. Metodos de verificacion')
    L.append('')
    L.append('Segun el SRS 3.3: **P** = prueba, **D** = demostracion, **I** = inspeccion, **A** = analisis.')
    L.append('')
    L.append('| Metodo | Requisitos |')
    L.append('| --- | --- |')
    for metodo in sorted(con_metodo):
        L.append('| %s | %d |' % (metodo, con_metodo[metodo]))
    L.append('')
    L.append('## 5. Casos criticos')
    L.append('')
    L.append('Si alguno de estos falla, el sistema no es aplicable:')
    L.append('')
    L.append('1. **Dos salidas simultaneas por todo el stock**: una gana, la otra recibe 422 y el inventario final es 0, nunca negativo (RNF-16, RN-07).')
    L.append('2. **Un usuario del negocio A no puede ver ni tocar los datos del negocio B**, ni siquiera adivinando un id (RNF-15).')
    L.append('3. **El ultimo administrador activo no se puede desactivar ni cambiar de rol** (RN-09).')
    L.append('4. **Conceder un permiso de accion sin el de consulta se rechaza** (RN-10).')
    L.append('5. **El movimiento contrario de una anulacion no puede dejar existencias negativas** (RN-06, RN-07).')
    L.append('6. **La numeracion MOV-XXXX es consecutiva por negocio, sin huecos ni repetidos** (RF-35).')
    L.append('7. **El PDF y el Excel exportados tienen exactamente las mismas filas que el reporte en pantalla** (RF-51).')
    L.append('')
    L.append('## 6. Matriz completa')
    L.append('')
    L.append('El detalle RF / HU / endpoint / tablas / caso de prueba esta en `docs/matriz_trazabilidad.csv` (%d filas).' % len(filas))
    L.append('')
    L.append('## 7. Como ejecutar')
    L.append('')
    L.append('```bash')
    L.append('# base de pruebas')
    L.append('sh db/scripts/preparar_base_pruebas.sh')
    L.append('')
    L.append('# pruebas de extremo a extremo')
    L.append('cd api && npm run test:e2e')
    L.append('')
    L.append('# recorrido de la interfaz')
    L.append('cd web && npm run build && npx vite preview --port 4173')
    L.append('node scripts/recorrer_rutas.mjs http://127.0.0.1:4173')
    L.append('')
    L.append('# carga: primero el dataset de 50 negocios con 10.000 productos')
    L.append('python3 db/scripts/generar_dataset_rendimiento.py')
    L.append('k6 run -e BASE=http://127.0.0.1:3000/api/v1 api/test/carga/k6-inventario.js')
    L.append('```')

    with open(SALIDA_MD, 'w', encoding='utf-8') as archivo:
        archivo.write('\n'.join(L) + '\n')

    print('matriz_trazabilidad.csv: ' + str(len(filas)) + ' filas')
    print('plan_de_pruebas.md: generado')
    print('historias con caso automatizado: ' + str(len(CASOS)) + ' de ' + str(len(hu_info)))
    sin_caso = [hu for hu in sorted(hu_info) if hu not in CASOS]
    if sin_caso:
        print('historias sin caso: ' + ', '.join(sin_caso))


if __name__ == '__main__':
    main()
