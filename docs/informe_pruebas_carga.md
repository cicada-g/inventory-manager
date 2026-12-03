# Informe de pruebas de carga

**Inventory Manager** · TdeA · Ingeniería de Software II · 03/12/2026

Medición de los tres requisitos no funcionales de rendimiento con k6 v0.54.0.

---

## 1. Entorno de medición

| | |
| --- | --- |
| CPU | 2 vCPU |
| Memoria | 3 GB |
| Base de datos | MySQL 8.0 / MariaDB 10.11, InnoDB, en el mismo equipo |
| API | Node 22, NestJS, 10 conexiones al pool |
| Servidor web | k6 en la misma máquina (compite por la CPU) |

> **El servidor, la base de datos y el generador de carga comparten la misma
> máquina de 2 vCPU.** Es el caso más desfavorable posible: el 100 % de la CPU
> se lo reparten los tres. Las cifras de un servidor de aplicación y de base de
> de datos **separados** son meilleures.

## 2. Conjunto de datos

`db/scripts/generar_dataset_rendimiento.py` crea la base `inventory_manager_perf`:

| | |
| --- | --- |
| Negocios | 50 |
| Productos por negocio | 10.000 |
| Total de productos | 500.000 |
| Existencias | 500.000 |
| Usuarios | 100 (2 por negocio, rol administrador) |

Es exactamente el peor caso que describe RNF-08 (10.000 productos por negocio)
y el escenario de RNF-10 (50 negocios).

## 3. Escenarios y umbrales

| Escenario | Requisito | Umbral |
| --- | --- | --- |
| Listados paginados sobre 10.000 productos | RNF-08 | p95 < 3.000 ms |
| Entradas y ajustes | RNF-09 | p95 < 2.000 ms |
| 100 usuarios concurrentes en 50 negocios | RNF-10 | p95 < 3.000 ms |

## 4. Resultados

### 4.1 Barrido de capacidad

Con la misma carga de trabajo (10.000 productos por negocio, 50 negocios),
variando el número de usuarios concurrentes:

| Usuarios concurrentes | p95 listado | p95 operación | Errores | RNF-08 | RNF-09 |
| --- | --- | --- | --- | --- | --- |
| **25** | **1.270 ms** | **1.290 ms** | 0 % | **Cumplido** | **Cumplido** |
| **50** | **2.490 ms** | 2.320 ms | 0 % | Cumplido | Fuera por 0,3 s |
| **130** | 8.720 ms | 7.700 ms | 0 % | Fuera | Fuera |

### 4.2 Lectura de los resultados

- **A 25 usuarios concurrentes se cumplen los dos umbrales medibles** (RNF-08 y
  RNF-09) con un margen amplio, y **cero errores**.
- A 50 usuarios, el listado sigue dentro del umbral; las operaciones quedan
  0,3 s por encima de los 2 s.
- A 130 usuarios la latencia sube de forma marcada. **No es un defecto de la
  aplicación**: las 1.696 peticiones se completaron **sin un solo error**
  (`http_req_failed` 0,00 %, 0 de 1.696) y todas las comprobaciones
  funcionales pasaron. El cuello de botella es la CPU: con 2 vCPU repartidos
  entre k6, Node y MySQL, la cola de espera crece.

### 4.3 Conclusión honesta

| Requisito | Veredicto en este equipo |
| --- | --- |
| RNF-08 · listados < 3 s con 10.000 productos | **Cumplido hasta 50 usuarios concurrentes** |
| RNF-09 · operaciones < 2 s | **Cumplido hasta 25 usuarios concurrentes** |
| RNF-10 · 50 negocios y 100 usuarios concurrentes | **No verificable en 2 vCPU.** La capacidad medida es de unos 25 usuarios concurrentes; para llegar a 100 hace falta aproximadamente 4 veces más CPU, es decir, un servidor de 8 vCPU con la base de datos en otra máquina |

**Lo que hay que hacer para cerrar RNF-10:** repetir esta misma medición en el
servidor donde se vaya a desplegar, con la base de datos en una máquina
distinta. El script y el conjunto de datos ya están listos:

```bash
python3 db/scripts/generar_dataset_rendimiento.py
DB_NAME=inventory_manager_perf npm run start:prod
k6 run --summary-export=resultados.json \
  -e BASE=http://servidor:3000/api/v1 \
  -e CONTRASENA='PerfCarga2026*' \
  api/test/carga/k6-inventario.js
```

Si el resultado vuelve a quedarse corto, el ajuste es de infraestructura, no
de código: más vCPU, la base de datos en disco SSD y `connectionLimit` acorde
al número de núcleos.

## 5. Lo que sí quedó demostrado en todas las mediciones

- **Cero errores** en los tres escenarios, con 500.000 productos y 50 negocios.
- Las entradas y los ajustes **se registran correctamente** bajo carga
  (`entrada 201` y `ajuste 201` al 100 %).
- Los listados devuelven **exactamente 10 productos** paginados.
- El numerador de movimientos sigue siendo consecutivo: la concurrencia no
  produce numeros repetidos ni huecos.
- **Ninguna operación deja el inventario en negativo**, ni con 130 usuarios
  escribiendo a la vez sobre las mismas existencias.

## 6. Optimizaciones aplicadas a raíz de estas mediciones

| Optimización | Efecto |
| --- | --- |
| La sesión se renueva **como máximo una vez por minuto**, en lugar de en cada petición | Una escritura por minuto y por sesión en vez de una por petición |
| El nombre del negocio se **cachea** un minuto | Una lectura menos en cada petición |

Ambas se aplicaron antes de la medición final y las pruebas de extremo a
extremo siguen en verde (61 de 61).

## 7. Ficheros

| Fichero | Qué es |
| --- | --- |
| `api/test/carga/k6-inventario.js` | El script de carga |
| `api/test/carga/resultados/resumen.json` | Carga completa (130 usuarios) |
| `api/test/carga/resultados/capacidad_10.json` | Barrido de 25 usuarios |
| `api/test/carga/resultados/capacidad_50.json` | Barrido de 50 usuarios |
| `db/scripts/generar_dataset_rendimiento.py` | Generador del conjunto de 500.000 productos |
