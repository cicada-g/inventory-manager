# Plan de pruebas

**Inventory Manager** · TdeA · Ingenieria de Software II · 02/12/2026

Cumple el criterio de aceptacion N.o 4 del SRS 3.6: *cada requisito esta asociado a un elemento de diseno del SDD y a, al menos, un caso de prueba del plan de pruebas*.

## 1. Alcance

| | |
| --- | --- |
| Requisitos funcionales | 55 |
| Requisitos no funcionales | 22 |
| Reglas de negocio | 14 |
| Requisitos de datos | 12 |
| Historias de usuario | 37 |
| Casos automatizados | 76 |
| Interfaces REST | 24 endpoints |

## 2. Niveles y herramientas

| Nivel | Alcance | Herramienta |
| --- | --- | --- |
| Unidad | Estado del producto, formato de fechas y moneda, permisos | Jest |
| Integracion | API completa contra MySQL real | Jest + Supertest |
| Extremo a extremo | Recorrido de las 33 rutas de la interfaz con Chromium | Playwright |
| Carga | RNF-08, RNF-09 y RNF-10 | k6 |
| Datos | Integridad del esquema y de los datos | db/scripts/verificar_datos.sql |

## 3. Ficheros de prueba

| Fichero | Casos | Que cubre |
| --- | --- | --- |
| `api/test/auth.e2e-spec.ts` | 21 | Sesion, bloqueo de cuenta, permisos, bitacora, aislamiento entre negocios, recuperacion de contrasena |
| `api/test/inventario.e2e-spec.ts` | 20 | Catalogo, productos, existencias, ajustes, movimientos, anulacion, concurrencia |
| `api/test/analisis.e2e-spec.ts` | 20 | Dashboard, notificaciones, reportes, exportacion PDF/Excel, usuarios, roles |
| `web/scripts/recorrer_rutas.mjs` | 33 | Todas las rutas de la interfaz, con deteccion de errores de consola |
| `api/test/carga/k6-inventario.js` | 3 | Rendimiento con 10.000 productos por negocio y 100 usuarios concurrentes |
| `db/scripts/verificar_datos.sql` | 25 | Integridad de los datos y de los invariantes de aislamiento |

## 4. Metodos de verificacion

Segun el SRS 3.3: **P** = prueba, **D** = demostracion, **I** = inspeccion, **A** = analisis.

| Metodo | Requisitos |
| --- | --- |
| P | 76 |

## 5. Casos criticos

Si alguno de estos falla, el sistema no es aplicable:

1. **Dos salidas simultaneas por todo el stock**: una gana, la otra recibe 422 y el inventario final es 0, nunca negativo (RNF-16, RN-07).
2. **Un usuario del negocio A no puede ver ni tocar los datos del negocio B**, ni siquiera adivinando un id (RNF-15).
3. **El ultimo administrador activo no se puede desactivar ni cambiar de rol** (RN-09).
4. **Conceder un permiso de accion sin el de consulta se rechaza** (RN-10).
5. **El movimiento contrario de una anulacion no puede dejar existencias negativas** (RN-06, RN-07).
6. **La numeracion MOV-XXXX es consecutiva por negocio, sin huecos ni repetidos** (RF-35).
7. **El PDF y el Excel exportados tienen exactamente las mismas filas que el reporte en pantalla** (RF-51).

## 6. Matriz completa

El detalle RF / HU / endpoint / tablas / caso de prueba esta en `docs/matriz_trazabilidad.csv` (76 filas).

## 7. Como ejecutar

```bash
# base de pruebas
sh db/scripts/preparar_base_pruebas.sh

# pruebas de extremo a extremo
cd api && npm run test:e2e

# recorrido de la interfaz
cd web && npm run build && npx vite preview --port 4173
node scripts/recorrer_rutas.mjs http://127.0.0.1:4173

# carga: primero el dataset de 50 negocios con 10.000 productos
python3 db/scripts/generar_dataset_rendimiento.py
k6 run -e BASE=http://127.0.0.1:3000/api/v1 api/test/carga/k6-inventario.js
```
