# Especificación de Requisitos de Software (SRS)

**Inventory Manager: sistema de gestión de inventarios multiempresa**

Miguel Triviño, Diego Sanabria y Dumas Restrepo · Tecnológico de Antioquia Institución Universitaria (TdeA) · Ingeniería de Software II · Docente: Yan Carlo Angarita Sanguino · Versión 1.0 · 17 de noviembre de 2026

## Control de versiones

| Versión | Fecha | Autor | Descripción del cambio | Aprobado por |
| --- | --- | --- | --- | --- |
| 0.1 | 12/11/2026 | Equipo | Catálogo de requerimientos, historias de usuario y modelo de datos (Parcial 1) | Docente |
| 0.9 | 16/11/2026 | Equipo | Reestructuración según ISO/IEC/IEEE 29148:2018 | Docente |
| 1.0 | 17/11/2026 | Equipo | Versión para entrega | Docente |

## 1. Introducción

### 1.1 Propósito

Este documento especifica qué debe hacer el sistema Inventory Manager, para quién, bajo qué condiciones y con qué límites. Está dirigido al equipo de desarrollo, al docente evaluador y a cualquier persona que deba diseñar, construir o probar el sistema. No describe cómo se programará: eso corresponde al Documento de Diseño (SDD). Su estructura sigue la norma ISO/IEC/IEEE 29148:2018, que reemplazó a IEEE 830-1998.

### 1.2 Planteamiento del problema

**Contexto.** Los pequeños y medianos negocios son la base de la economía colombiana: según cifras del Ministerio de Comercio, Industria y Turismo, las mipymes son el 95,3 % del tejido empresarial y generan cerca del 79 % del empleo ([La Nota Económica](https://lanotaeconomica.com.co/?p=38405)). En el Registro Único Empresarial (RUES) de 2024 había 1.739.405 empresas, de las cuales alrededor del 92 % eran microempresas y el 6 % pequeñas ([Asobancaria, con datos de Confecámaras](https://www.asobancaria.com/wp-content/uploads/2026/03/4.-Ana-Maiguashca-Escenario-Transformacion.pdf)).

**Situación.** Para un negocio que compra y vende productos, saber qué tiene, en qué almacén y cuándo se está agotando es una necesidad diaria. Sin embargo, el indicador de registros contables fue el de mayor informalidad entre los micronegocios en 2024: el 95,3 % no los llevaba, según el DANE (cifra provisional; [DANE, IMIE 2024](https://www.dane.gov.co/files/operaciones/IMIE/cp-IMIE-2024.pdf)). No equivale al control de inventario, pero muestra que buena parte de los negocios pequeños no mantiene registros formales de su operación. Además, la falta de conocimientos en tecnologías de la información se señala como una barrera para que las pymes se digitalicen ([La Nota Económica](https://lanotaeconomica.com.co/?p=41603)).

**Problema.** Existen programas de inventario, pero un negocio sin personal técnico necesita uno que pueda aprender a usar con rapidez y en cuyos datos pueda confiar: existencias que no queden en negativo, movimientos que no se alteren e historial auditable. Sin una herramienta así, es probable que recurra a registros manuales o dispersos, con riesgo de errores de conteo, productos agotados sin aviso y pérdida de historial.

**Alcance de la afirmación.** El planteamiento combina datos oficiales con una hipótesis del equipo: que la complejidad de las herramientas disponibles es un obstáculo para estos negocios. Esa hipótesis no se ha validado con usuarios reales (véase la sección 2.7).

**Formulación.** ¿Cómo diseñar un sistema de gestión de inventarios multiempresa que los pequeños y medianos negocios de Colombia puedan aprender a usar sin capacitación técnica y en el que puedan confiar para controlar sus existencias y movimientos?

### 1.3 Objetivos

**Objetivo general.** Especificar, diseñar y prototipar Inventory Manager, un sistema web de gestión de inventarios multiempresa, sencillo de usar y confiable para pequeños y medianos negocios de Colombia, como base para su desarrollo completo.

**Objetivos específicos:**

- Definir los requisitos funcionales, no funcionales, las historias de usuario y los casos de uso del sistema.
- Diseñar la interfaz de usuario (41 pantallas), la arquitectura y el modelo de datos.
- Garantizar la confiabilidad de la información mediante reglas de integridad (existencias nunca negativas, movimientos inmutables, bitácora de auditoría) y aislamiento de los datos por negocio.
- Verificar el sistema con un plan de pruebas trazable a los requisitos.
- Documentar la instalación y el uso del sistema mediante manuales.

### 1.4 Justificación

- **Social y económica:** el segmento al que se dirige es la gran mayoría de las empresas y del empleo del país (sección 1.2); una herramienta simple y confiable contribuye a que estos negocios controlen su operación.
- **Técnica:** el diseño multiempresa (un usuario con varios negocios y un rol en cada uno), el aislamiento de datos y las transacciones atómicas responden a la confiabilidad que necesita el segmento.
- **Académica:** aplica ingeniería de requisitos (ISO/IEC/IEEE 29148), diseño (IEEE 1016) y pruebas (ISO/IEC/IEEE 29119) a un problema real.
- **Proyección:** el diseño deja abierta la posibilidad de ofrecerlo a otros negocios. Para ello faltan, entre otros, la validación con usuarios, la protección de datos personales (Ley 1581 de 2012) y las pruebas de seguridad y de carga.

### 1.5 Alcance del producto

**Nombre:** Inventory Manager.

**Objetivo:** permitir que negocios de distinto tipo (tienda, supermercado, veterinaria, entre otros) controlen sus productos, proveedores, almacenes y existencias, registren entradas, salidas y ajustes, y consulten alertas y reportes, con datos aislados por negocio.

**Incluye:**

- Gestión multiempresa: un usuario puede pertenecer a varios negocios con un rol distinto en cada uno.
- Doce módulos: autenticación, dashboard, productos, categorías, proveedores, almacenes, inventario, movimientos, usuarios, roles y permisos, reportes, configuración y perfil, más una bitácora de auditoría.
- Control de existencias por producto y almacén, con estados Disponible, Stock bajo y Agotado.
- Alertas de stock bajo, agotado y traslado pendiente.
- Reportes con filtros y exportación a PDF y Excel.
- Persistencia en MySQL 8.0 (19 tablas).

**No incluye en esta versión:**

- Facturación, punto de venta ni órdenes de compra.
- Integración con sistemas contables o ERP.
- Aplicación móvil nativa (la interfaz web es responsiva).
- Métodos de valoración distintos al precio de compra (PEPS, promedio ponderado).
- Creación de traslados entre almacenes desde la interfaz; solo se visualizan (RF-38).

### 1.6 Definiciones, siglas y abreviaturas

| Término | Definición |
| --- | --- |
| SRS | Software Requirements Specification: especificación de requisitos de software. |
| SDD | Software Design Description: documento de diseño. |
| RF / RNF | Requisito funcional / requisito no funcional. |
| RI / RD | Requisito de interfaz / requisito de datos. |
| RN | Regla de negocio. |
| HU | Historia de usuario. |
| CU | Caso de uso. |
| VAL / EX | Validación / excepción de una historia de usuario. |
| Negocio | Empresa registrada en el sistema; unidad de aislamiento de los datos. |
| Existencia | Cantidad actual de un producto en un almacén. |
| Movimiento | Operación que modifica existencias: entrada, salida, ajuste o traslado. |
| Stock mínimo / máximo | Umbrales configurados por producto para el estado y las alertas. |
| Rol | Conjunto de permisos que un usuario tiene en un negocio. |
| SKU | Código interno único de un producto dentro de un negocio. |
| NIT | Número de Identificación Tributaria. |
| ACID | Atomicidad, consistencia, aislamiento y durabilidad de las transacciones. |

### 1.7 Referencias

- ISO/IEC/IEEE 29148:2018, *Systems and software engineering — Life cycle processes — Requirements engineering*.
- Parcial 1: *Inventory Manager: Especificación de Requerimientos, Diseño de Interfaces y Modelo de Datos* (12/11/2026).
- Entregable del Taller N.º 9: *Diseño de Interfaces de Usuario (UI) y Flujo de Navegación* (11/11/2026).
- Script `inventory_manager_schema.sql` y diagrama entidad-relación del proyecto.
- Repositorio: https://github.com/cicada-g/inventory-manager
- Ley 1581 de 2012 (protección de datos personales, Colombia).

Fuentes del planteamiento del problema (consultadas en noviembre de 2026):

- La Nota Económica: cifras del Ministerio de Comercio sobre mipymes. https://lanotaeconomica.com.co/?p=38405
- Asobancaria, con datos de Confecámaras (RUES 2024). https://www.asobancaria.com/wp-content/uploads/2026/03/4.-Ana-Maiguashca-Escenario-Transformacion.pdf
- DANE, Índice Multidimensional de Informalidad Empresarial 2024. https://www.dane.gov.co/files/operaciones/IMIE/cp-IMIE-2024.pdf
- La Nota Económica: barreras de digitalización de las pymes. https://lanotaeconomica.com.co/?p=41603

### 1.8 Visión general del documento

La sección 2 describe el producto en términos generales. La sección 3 contiene los requisitos específicos (funcionales, de interfaz, no funcionales, de datos, reglas de negocio y criterios de aceptación). La sección 4 presenta los modelos de análisis (actores y casos de uso). La sección 5 muestra la trazabilidad y la sección 6 reúne los apéndices.

## 2. Descripción general

### 2.1 Perspectiva del producto

Inventory Manager es un sistema nuevo e independiente, concebido como aplicación web cliente-servidor con base de datos relacional MySQL. En esta etapa existe un prototipo visual estático de 41 pantallas (HTML5 y CSS3, sin JavaScript ni frameworks) que valida la navegación y la interfaz; la lógica funcional se integrará en las etapas siguientes.

### 2.2 Funciones del producto

| Módulo | Capacidades principales |
| --- | --- |
| Autenticación | Inicio y cierre de sesión, recuperación de contraseña, selección y cambio de negocio. |
| Dashboard | Indicadores, gráfica de entradas y salidas, accesos rápidos y notificaciones. |
| Productos | Registro, listado con filtros, detalle, edición y desactivación. |
| Categorías | Registro, listado, edición y desactivación, con jerarquía opcional. |
| Proveedores | Registro, listado, detalle, edición y desactivación. |
| Almacenes | Registro, listado, detalle, edición y desactivación. |
| Inventario | Existencias por almacén, disponibilidad y ajustes. |
| Movimientos | Entradas, salidas, historial y detalle con numeración consecutiva. |
| Usuarios | Registro, listado, detalle, edición y desactivación. |
| Roles y permisos | Roles predeterminados y personalizados, matriz de permisos. |
| Reportes | Reportes filtrados y exportación a PDF y Excel. |
| Configuración y perfil | Datos del negocio, preferencias de alertas y perfil del usuario. |
| Auditoría | Bitácora de acciones de los usuarios. |

### 2.3 Características de los usuarios

El rol se asigna por negocio. Existen cinco roles predeterminados, disponibles en todos los negocios, y cada negocio puede crear roles adicionales.

| Rol | Descripción y permisos | Conocimiento previo |
| --- | --- | --- |
| Administrador | Acceso total: usuarios, roles, configuración, inventario y reportes. | Gestión del negocio; nivel informático básico. |
| Encargado de inventario | Gestiona productos, categorías, proveedores, existencias, movimientos y ajustes. | Manejo de bodega e inventarios. |
| Operador | Registra entradas y salidas; consulta existencias y movimientos. | Operación de bodega. |
| Vendedor / Cajero | Registra salidas por venta; consulta existencias. | Atención al cliente. |
| Auditor / Consulta | Solo consulta información y reportes; no modifica datos. | Lectura de reportes. |

### 2.4 Restricciones

- **Tecnológicas:** prototipo en HTML5 y CSS3 estáticos sin frameworks (RNF-20); persistencia en MySQL 8.0 con motor InnoDB (RNF-21).
- **Seguridad:** comunicación por HTTPS y permisos verificados en el servidor (RNF-12, RNF-14).
- **Normativas:** tratamiento de datos personales conforme a la Ley 1581 de 2012.
- **Académicas:** el proyecto se desarrolla en equipo de tres integrantes dentro del calendario de Ingeniería de Software II.
- **Idioma y formato:** interfaz en español, valores en pesos colombianos y fechas AAAA-MM-DD (RNF-04).

### 2.5 Supuestos y dependencias

- Los usuarios disponen de un navegador actualizado y conexión a Internet.
- Existe un servicio de correo (SMTP) para la recuperación de contraseña y el resumen semanal.
- El motor MySQL 8.0 está disponible en el entorno de despliegue.
- Los precios se manejan en una sola moneda (peso colombiano).
- Cada producto tiene un único proveedor principal.

### 2.6 Estado actual del proyecto

El prototipo de interfaces y el modelo de datos están listos; la lógica funcional, la API y las pruebas siguen pendientes.

| Componente | Estado | Observación |
| --- | --- | --- |
| Prototipo de interfaces (HTML5 y CSS3, 41 pantallas) | Implementado | Navegación verificada sin enlaces rotos; datos de prueba ficticios (Taller N.º 9). |
| Requisitos e historias de usuario | Especificados | 55 RF, 22 RNF y 37 HU (Parcial 1 y este documento). |
| Modelo de datos (MySQL 8.0, 19 tablas) | Diseñado | Script SQL y diagrama entidad-relación; faltan los ajustes del apéndice 6.3. |
| Lógica funcional y API | Pendiente | Se integrará después del prototipo. |
| Pruebas | Pendiente | El plan de pruebas está en elaboración; no se ha ejecutado ninguna prueba. |

**Limitaciones conocidas:**

- El prototipo es estático: las validaciones, los cálculos (estado del producto, valor del inventario) y las exportaciones solo se muestran como ejemplo.
- Los requisitos de rendimiento y escalabilidad (RNF-08 a RNF-10) no pueden medirse hasta contar con el servidor y la base de datos en funcionamiento.

### 2.7 Metodología de levantamiento y validación

El trabajo avanzó por entregas sucesivas: el prototipo de interfaces (Taller N.º 9, 11/11/2026), el documento maestro de requerimientos, historias y modelo de datos (Parcial 1, 12/11/2026) y esta documentación. No se realizaron entrevistas, encuestas ni pruebas con usuarios reales.

| Fuente | Técnica | Aporte |
| --- | --- | --- |
| Equipo de desarrollo (tres integrantes) | Análisis del dominio: inventarios de tienda, supermercado y veterinaria | Alcance, roles, requisitos funcionales y no funcionales, historias de usuario |
| DANE, Confecámaras, Ministerio de Comercio | Revisión documental | Contexto y justificación (secciones 1.2 y 1.4) |
| Normas ISO/IEC/IEEE 29148, IEEE 1016 y ISO/IEC/IEEE 29119 | Revisión normativa | Estructura y criterios de calidad de los documentos |
| Prototipo de 41 pantallas | Prototipado de interfaces | Flujo de navegación y campos de los formularios (requisitos de datos) |

**Validación recomendada antes de un lanzamiento público:** entrevistar a propietarios o encargados de negocios de los tres tipos (tienda, supermercado, veterinaria) para confirmar el problema, y observar a personas sin capacitación previa mientras registran una entrada, una salida y consultan el stock bajo. Con esos resultados se ajustan los requisitos de usabilidad (RNF-01 a RNF-05).

## 3. Requisitos específicos

**Convenciones.** Cada requisito tiene un identificador único y es verificable por prueba, demostración, inspección o análisis. Los RF se leen precedidos por «El sistema deberá». La prioridad es Alta, Media o Baja según qué tan crítico sea el requisito para la operación del inventario.

### 3.1 Requisitos funcionales

| ID | Módulo | Requisito | Prioridad |
| --- | --- | --- | --- |
| RF-01 | Autenticación | Permitir iniciar sesión con correo electrónico y contraseña. | Alta |
| RF-02 | Autenticación | Validar las credenciales y mostrar un error genérico sin revelar cuál dato falló. | Alta |
| RF-03 | Autenticación | Permitir recuperar la contraseña mediante un enlace temporal enviado al correo registrado. | Media |
| RF-04 | Autenticación | Mostrar los negocios del usuario con su tipo y su rol, y permitir elegir con cuál trabajar. | Alta |
| RF-05 | Autenticación | Permitir cambiar de negocio sin cerrar la sesión. | Media |
| RF-06 | Autenticación | Permitir cerrar la sesión y regresar al inicio de sesión. | Media |
| RF-07 | Autenticación | Restringir módulos y acciones visibles según los permisos del rol en el negocio activo. | Alta |
| RF-08 | Dashboard | Mostrar total de productos, disponibles, stock bajo, agotados y valor del inventario. | Alta |
| RF-09 | Dashboard | Mostrar una gráfica comparativa de entradas y salidas de los últimos seis meses. | Media |
| RF-10 | Dashboard | Mostrar accesos rápidos, actividad reciente, productos con existencias bajas y últimos movimientos. | Media |
| RF-11 | Dashboard | Generar notificaciones de stock bajo, agotado y traslado pendiente, con el contador de no leídas. | Media |
| RF-12 | Productos | Registrar productos con nombre, SKU, código de barras, descripción, categoría, proveedor, unidad, precios de compra y venta, stock mínimo y máximo, imagen y estado. | Alta |
| RF-13 | Productos | Listar productos con búsqueda, filtros por categoría y estado, orden por nombre, precio o existencias, y paginación. | Alta |
| RF-14 | Productos | Mostrar el detalle de un producto con su información general, existencias por almacén e historial de movimientos. | Media |
| RF-15 | Productos | Permitir editar un producto existente. | Alta |
| RF-16 | Productos | Permitir desactivar y reactivar productos sin perder su historial. | Media |
| RF-17 | Productos | Calcular automáticamente el estado (Disponible, Stock bajo o Agotado) según existencias y stock mínimo. | Alta |
| RF-18 | Categorías | Registrar categorías con nombre, descripción, estado y categoría padre opcional. | Alta |
| RF-19 | Categorías | Listar categorías con búsqueda, filtro por estado, cantidad de productos y paginación. | Media |
| RF-20 | Categorías | Permitir editar una categoría. | Media |
| RF-21 | Categorías | Permitir desactivar una categoría, impidiendo su uso en productos nuevos. | Media |
| RF-22 | Proveedores | Registrar proveedores con tipo y número de identificación, razón social, contacto, teléfono, correo, dirección, ciudad, descripción y estado. | Alta |
| RF-23 | Proveedores | Listar proveedores con filtros por búsqueda, ciudad y estado. | Media |
| RF-24 | Proveedores | Mostrar el detalle de un proveedor con sus productos asociados. | Media |
| RF-25 | Proveedores | Permitir editar y desactivar proveedores. | Media |
| RF-26 | Almacenes | Registrar almacenes con nombre, código, descripción, dirección, responsable y estado. | Alta |
| RF-27 | Almacenes | Listar almacenes con responsable, cantidad de productos y estado. | Media |
| RF-28 | Almacenes | Mostrar el detalle de un almacén con sus productos y movimientos. | Media |
| RF-29 | Almacenes | Permitir editar y desactivar almacenes. | Media |
| RF-30 | Inventario | Mostrar existencias por producto y almacén, con mínimo, máximo y estado, filtrables por categoría, almacén y estado. | Alta |
| RF-31 | Inventario | Mostrar la disponibilidad de un producto en cada almacén. | Media |
| RF-32 | Inventario | Permitir ajustar el inventario (aumento o disminución) con producto, almacén, cantidad, motivo y observaciones. | Alta |
| RF-33 | Movimientos | Registrar entradas con proveedor, producto, almacén de destino, cantidad, costo unitario, fecha y observaciones. | Alta |
| RF-34 | Movimientos | Registrar salidas con producto, almacén de origen, cantidad, motivo, fecha y observaciones, validando existencias suficientes. | Alta |
| RF-35 | Movimientos | Asignar a cada movimiento un número consecutivo (MOV-0001, MOV-0002…) y actualizar las existencias automáticamente. | Alta |
| RF-36 | Movimientos | Listar el historial de movimientos con filtros por tipo, fecha y almacén. | Alta |
| RF-37 | Movimientos | Mostrar el detalle de un movimiento con producto, tipo, cantidad, proveedor, almacén, costo, responsable, fecha, estado y observaciones. | Media |
| RF-38 | Movimientos | Visualizar los traslados entre almacenes y su estado (pendiente o completado). | Baja |
| RF-39 | Usuarios | Registrar usuarios con nombre, apellidos, correo, teléfono, contraseña, rol y estado. | Alta |
| RF-40 | Usuarios | Listar los usuarios del negocio con rol, fecha de vinculación y estado, y mostrar su detalle. | Media |
| RF-41 | Usuarios | Permitir editar los datos, el rol y la contraseña de un usuario. | Media |
| RF-42 | Usuarios | Permitir desactivar y reactivar usuarios sin perder su historial de actividad. | Media |
| RF-43 | Roles y permisos | Listar los roles del negocio (predeterminados y personalizados) con usuarios y estado, y mostrar su detalle. | Media |
| RF-44 | Roles y permisos | Permitir crear roles personalizados con nombre, descripción y estado. | Media |
| RF-45 | Roles y permisos | Configurar los permisos de cada rol por módulo (consultar, crear, editar, eliminar) y permisos específicos (entradas, salidas, ajustes, reportes, configuración). | Alta |
| RF-46 | Roles y permisos | Proteger los roles predeterminados impidiendo su eliminación. | Media |
| RF-47 | Reportes | Generar reportes filtrados por rango de fechas, categoría, almacén y tipo de movimiento. | Alta |
| RF-48 | Reportes | Presentar el reporte general de inventario con existencias, valor y estado por producto. | Alta |
| RF-49 | Reportes | Presentar el reporte de productos con stock bajo y agotados. | Media |
| RF-50 | Reportes | Presentar el historial de operaciones y la gráfica de entradas versus salidas. | Media |
| RF-51 | Reportes | Permitir exportar los reportes en formato PDF y Excel. | Media |
| RF-52 | Configuración | Permitir editar los datos del negocio: nombre comercial, razón social, identificación tributaria, tipo, contacto, ubicación, logo y estado. | Media |
| RF-53 | Configuración | Permitir activar o desactivar las alertas de stock bajo y el resumen semanal por correo. | Baja |
| RF-54 | Perfil | Mostrar el perfil del usuario con correo, rol, negocio activo y último acceso. | Baja |
| RF-55 | Auditoría | Registrar en una bitácora las acciones de creación, edición, desactivación y movimientos de los usuarios. | Media |

### 3.2 Requisitos de interfaces externas

| ID | Tipo | Requisito |
| --- | --- | --- |
| RI-01 | Usuario | La interfaz será web, en español, con barra lateral y barra superior constantes, migas de pan y la guía de estilos del prototipo (41 pantallas). |
| RI-02 | Software | El cliente funcionará en las dos últimas versiones de Chrome, Edge, Firefox y Safari. |
| RI-03 | Software | El sistema se conectará a una base de datos MySQL 8.0 (InnoDB). |
| RI-04 | Comunicación | Toda comunicación entre cliente y servidor usará HTTPS con TLS 1.2 o superior. |
| RI-05 | Comunicación | El sistema enviará correos por SMTP para la recuperación de contraseña (RF-03) y el resumen semanal (RF-53). |
| RI-06 | Software | La interfaz de programación (API) se documentará con la especificación OpenAPI definida en el SDD. |
| RI-07 | Archivos | Los reportes se exportarán como archivos PDF y Excel (RF-51); las imágenes se cargarán como JPG o PNG. |
| RI-08 | Hardware | No se exigen dispositivos especiales; basta un equipo con navegador, con pantallas de 360 px a 1920 px de ancho. |

### 3.3 Requisitos no funcionales

Métodos de verificación: **P** = prueba, **D** = demostración, **I** = inspección, **A** = análisis.

| ID | Categoría | Requisito | Verif. |
| --- | --- | --- | --- |
| RNF-01 | Usabilidad | Todas las pantallas incluirán barra lateral y barra superior constantes; cualquier módulo será alcanzable en máximo dos clics desde el dashboard. | D |
| RNF-02 | Usabilidad | La interfaz seguirá una guía de estilos única (paleta, tipografía, botones, alertas y formularios) definida en variables CSS. | I |
| RNF-03 | Usabilidad | Toda acción de registro o edición informará su resultado con un mensaje claro de éxito o de error. | P |
| RNF-04 | Usabilidad | La interfaz estará en español, con valores en pesos colombianos (ej.: $ 18.450.000) y fechas en formato AAAA-MM-DD. | I |
| RNF-05 | Accesibilidad | Los campos de formulario tendrán etiqueta asociada y los colores cumplirán un contraste equivalente al nivel AA de WCAG 2.1. | I, P |
| RNF-06 | Compatibilidad | La aplicación será responsiva y utilizable desde 360 px hasta 1920 px de ancho. | P |
| RNF-07 | Compatibilidad | Funcionará en las dos últimas versiones de Chrome, Edge, Firefox y Safari. | P |
| RNF-08 | Rendimiento | Los listados paginados cargarán en menos de 3 segundos con hasta 10.000 productos por negocio. | P |
| RNF-09 | Rendimiento | Las operaciones de registro (entradas, salidas y ajustes) se completarán en menos de 2 segundos. | P |
| RNF-10 | Escalabilidad | El sistema soportará al menos 50 negocios y 100 usuarios concurrentes sin superar los tiempos de RNF-08 y RNF-09. | P, A |
| RNF-11 | Seguridad | Las contraseñas tendrán mínimo 8 caracteres y se almacenarán con un hash seguro (bcrypt o similar), nunca en texto plano. | I, P |
| RNF-12 | Seguridad | Toda comunicación usará HTTPS con TLS 1.2 o superior. | I |
| RNF-13 | Seguridad | La sesión expirará tras 30 minutos de inactividad (7 días con «Recordar sesión») y la cuenta se bloqueará 15 minutos tras 5 intentos fallidos consecutivos. | P |
| RNF-14 | Seguridad | Los permisos se verificarán en el servidor en cada operación, no solo ocultando opciones en la interfaz. | P |
| RNF-15 | Seguridad | Los datos de cada negocio estarán aislados: ninguna consulta devolverá ni modificará información de otro negocio. | P, A |
| RNF-16 | Integridad | Los movimientos se ejecutarán en transacciones atómicas (ACID) y las existencias nunca quedarán negativas. | P |
| RNF-17 | Disponibilidad | Disponibilidad mínima del 99 % mensual en horario laboral. | A |
| RNF-18 | Disponibilidad | Copia de seguridad diaria de la base de datos con retención mínima de 30 días. | I, D |
| RNF-19 | Trazabilidad | La bitácora se conservará como mínimo un año y no podrá modificarse desde la interfaz. | I, P |
| RNF-20 | Restricción tecnológica | El prototipo de interfaces se construirá con HTML5 y CSS3 estáticos, sin frameworks externos, con navegación por hipervínculos. | I |
| RNF-21 | Restricción tecnológica | La persistencia se implementará en MySQL 8.0 con motor InnoDB, llaves foráneas y restricciones de integridad. | I |
| RNF-22 | Mantenibilidad | El código se organizará por módulos (carpetas por funcionalidad) y reutilizará hojas de estilo comunes. | I |

### 3.4 Requisitos de datos y base de datos

| ID | Requisito |
| --- | --- |
| RD-01 | El modelo constará de 19 tablas en MySQL 8.0: 4 catálogos (`tipo_negocio`, `unidad_medida`, `motivo_movimiento`, `permiso`), 5 de seguridad y acceso (`negocio`, `usuario`, `rol`, `usuario_negocio`, `rol_permiso`), 4 de gestión del catálogo (`categoria`, `proveedor`, `producto`, `almacen`), 3 de inventario (`existencia`, `movimiento`, `movimiento_detalle`) y 3 de apoyo (`notificacion`, `bitacora_actividad`, `recuperacion_contrasena`). |
| RD-02 | Las tablas de datos incluirán `negocio_id` para aislar la información de cada negocio (RNF-15). |
| RD-03 | Cada usuario tendrá nombre, apellidos, correo único, teléfono opcional, hash de contraseña, estado y último acceso. |
| RD-04 | La relación usuario–negocio será N:M mediante `usuario_negocio`, única por (usuario, negocio), con rol, estado y fecha de vinculación. |
| RD-05 | Cada producto tendrá SKU único por negocio, con las restricciones precio de venta ≥ precio de compra y stock máximo ≥ stock mínimo. |
| RD-06 | Las existencias se guardarán por producto y almacén, únicas por (producto, almacén) y con cantidad ≥ 0. |
| RD-07 | Cada movimiento tendrá número único por negocio (MOV-0001…) y un detalle con cantidad > 0; los ajustes guardarán la existencia previa. |
| RD-08 | Los registros no se eliminan: se desactivan mediante el campo `estado` (ACTIVO / INACTIVO); los movimientos se anulan, no se borran. |
| RD-09 | Unicidades por negocio: categoría (nombre), proveedor (tipo y número de identificación), almacén (código) y rol (nombre); el NIT del negocio es único en todo el sistema. |
| RD-10 | Las solicitudes de recuperación guardarán el hash del token, su fecha de expiración y si ya fue usado. |
| RD-11 | La bitácora registrará negocio, usuario, acción, entidad afectada y fecha, sin permitir su edición desde la aplicación. |
| RD-12 | Para cumplir RNF-13, el sistema almacenará por usuario el número de intentos fallidos consecutivos y la fecha de fin del bloqueo. |

### 3.5 Reglas de negocio transversales

Las reglas propias de cada historia de usuario (RN-xx.x) se consolidan en estas reglas generales.

| ID | Regla |
| --- | --- |
| RN-01 | El estado de un producto es **Agotado** si sus existencias son 0, **Stock bajo** si son menores o iguales al stock mínimo y **Disponible** en los demás casos. |
| RN-02 | El valor del inventario es la suma de existencias por precio de compra de los productos activos del negocio activo. |
| RN-03 | Toda consulta o modificación se limita al negocio activo de la sesión. |
| RN-04 | El rol se asigna por negocio: un mismo usuario puede ser administrador en uno y auditor en otro. |
| RN-05 | Los productos, proveedores, categorías, almacenes y usuarios no se eliminan; se desactivan y pueden reactivarse. |
| RN-06 | Los movimientos son inmutables: no se editan ni se eliminan, solo se anulan con un movimiento contrario. |
| RN-07 | El número de movimiento es consecutivo por negocio y las existencias nunca pueden quedar negativas. |
| RN-08 | Una categoría o un proveedor con productos activos no puede desactivarse sin reasignarlos; un almacén con existencias mayores a 0 no puede desactivarse. |
| RN-09 | El último administrador activo de un negocio no puede desactivarse ni cambiar de rol; el rol Administrador conserva todos los permisos. |
| RN-10 | Los permisos «crear», «editar» y «eliminar» de un módulo requieren el permiso «consultar» del mismo módulo. |
| RN-11 | Se genera una alerta cuando las existencias son menores o iguales al stock mínimo o iguales a 0, solo si el negocio tiene las alertas activas; no se duplican alertas no leídas del mismo producto y tipo. |
| RN-12 | Un producto nuevo inicia con existencias en 0; la unidad de medida no puede cambiarse si el producto ya tiene movimientos. |
| RN-13 | Las entradas solo aceptan proveedores, productos y almacenes activos, y su fecha no puede ser futura. |
| RN-14 | El enlace de recuperación de contraseña expira a los 30 minutos y se usa una sola vez; la nueva contraseña no puede ser igual a la anterior. |

### 3.6 Criterios de aceptación

El producto se considerará aceptado cuando se cumpla todo lo siguiente:

1. Los requisitos funcionales de prioridad Alta ejecutan su camino feliz sin defectos críticos ni altos abiertos.
2. Cada validación (VAL) y excepción (EX) de las historias de usuario responde con el comportamiento y el mensaje especificados.
3. Los 22 requisitos no funcionales se verifican con su método y los medibles cumplen su umbral (RNF-08, RNF-09, RNF-10, RNF-13).
4. Cada requisito está asociado a un elemento de diseño del SDD y a, al menos, un caso de prueba del plan de pruebas.
5. El prototipo no contiene enlaces rotos y todas las pantallas son alcanzables desde `index.html`.
6. La documentación coincide con la versión final del software.

## 4. Modelos de análisis

### 4.1 Actores

| Actor | Tipo | Descripción |
| --- | --- | --- |
| Administrador | Principal | Gestiona todo el negocio. |
| Encargado de inventario | Principal | Gestiona catálogo, existencias y movimientos. |
| Operador | Principal | Registra entradas y salidas. |
| Vendedor / Cajero | Principal | Registra salidas por venta. |
| Auditor / Consulta | Principal | Consulta información y reportes. |
| Servicio de correo (SMTP) | Secundario | Entrega los correos de recuperación y el resumen semanal. |

### 4.2 Matriz rol–módulo

Derivada de las historias de usuario. **C** = consultar, **G** = gestionar (registrar, editar, desactivar), **—** = sin acceso. Los roles personalizados pueden ajustar estos permisos (RF-45).

| Módulo | Administrador | Encargado de inventario | Operador | Vendedor / Cajero | Auditor / Consulta |
| --- | --- | --- | --- | --- | --- |
| Dashboard | C | C | — | — | C |
| Productos, categorías y proveedores | C, G | C, G | — | — | C |
| Almacenes | C, G | C | — | — | C |
| Inventario (existencias) | C, G (ajustes) | C, G (ajustes) | C | C | C |
| Entradas de mercancía | G | G | G | — | — |
| Salidas de mercancía | G | G | G | G | — |
| Historial de movimientos | C | C | C | — | C |
| Usuarios | C, G | — | — | — | C |
| Roles y permisos | C, G | — | — | — | — |
| Reportes | C, exportar | C, exportar | — | — | C |
| Configuración del negocio | G | — | — | — | — |
| Perfil y cambio de negocio | C | C | C | C | C |

### 4.3 Catálogo de casos de uso e historias de usuario

Cada historia de usuario (HU) corresponde a un caso de uso (CU) con el mismo número. Las fichas completas, con reglas de negocio, validaciones y excepciones, están en el Parcial 1.

| CU / HU | Nombre | Actor principal | Prioridad |
| --- | --- | --- | --- |
| 01 | Iniciar sesión | Usuario registrado | Alta |
| 02 | Recuperar contraseña | Usuario registrado | Media |
| 03 | Seleccionar y cambiar de negocio | Usuario autenticado | Alta |
| 04 | Cerrar sesión | Usuario autenticado | Media |
| 05 | Consultar el dashboard | Administrador, Encargado, Auditor | Alta |
| 06 | Consultar notificaciones de alerta | Administrador, Encargado | Media |
| 07 | Listar y filtrar productos | Administrador, Encargado, Auditor | Alta |
| 08 | Registrar producto | Administrador, Encargado | Alta |
| 09 | Consultar detalle de producto | Administrador, Encargado, Auditor | Media |
| 10 | Editar producto | Administrador, Encargado | Alta |
| 11 | Desactivar producto | Administrador, Encargado | Media |
| 12 | Consultar categorías | Administrador, Encargado, Auditor | Media |
| 13 | Registrar categoría | Administrador, Encargado | Alta |
| 14 | Editar y desactivar categoría | Administrador, Encargado | Media |
| 15 | Consultar proveedores y su detalle | Administrador, Encargado, Auditor | Media |
| 16 | Registrar proveedor | Administrador, Encargado | Alta |
| 17 | Editar y desactivar proveedor | Administrador, Encargado | Media |
| 18 | Consultar almacenes y su detalle | Administrador, Encargado, Auditor | Media |
| 19 | Registrar almacén | Administrador | Alta |
| 20 | Editar y desactivar almacén | Administrador | Media |
| 21 | Consultar existencias | Administrador, Encargado, Operador, Auditor | Alta |
| 22 | Consultar disponibilidad por almacén | Administrador, Encargado, Operador, Auditor | Media |
| 23 | Ajustar inventario | Administrador, Encargado | Alta |
| 24 | Registrar entrada de mercancía | Administrador, Encargado, Operador | Alta |
| 25 | Registrar salida de mercancía | Administrador, Encargado, Operador, Vendedor | Alta |
| 26 | Consultar el historial de movimientos | Administrador, Encargado, Operador, Auditor | Alta |
| 27 | Consultar detalle de un movimiento | Administrador, Encargado, Operador, Auditor | Media |
| 28 | Consultar usuarios y su detalle | Administrador, Auditor | Media |
| 29 | Registrar usuario | Administrador | Alta |
| 30 | Editar y desactivar usuario | Administrador | Media |
| 31 | Consultar roles y su detalle | Administrador | Media |
| 32 | Crear rol personalizado | Administrador | Media |
| 33 | Configurar permisos de un rol | Administrador | Alta |
| 34 | Generar reportes con filtros | Administrador, Encargado, Auditor | Alta |
| 35 | Exportar reportes | Administrador, Encargado | Media |
| 36 | Configurar datos y preferencias del negocio | Administrador | Media |
| 37 | Consultar mi perfil | Usuario autenticado | Baja |

### 4.4 Especificación de los casos de uso críticos

**CU-01: Iniciar sesión**

- **Actor principal:** Usuario registrado.
- **Precondición:** la cuenta existe y está en estado Activo.
- **Flujo principal:** (1) el usuario abre `index.html` y pulsa «Ingresar al prototipo»; (2) el sistema muestra el formulario; (3) el usuario escribe correo y contraseña y, si lo desea, marca «Recordar sesión»; (4) pulsa «Iniciar sesión»; (5) el sistema valida las credenciales y registra el último acceso; (6) el sistema muestra «Selecciona un negocio».
- **Flujos alternativos y excepciones:** credenciales incorrectas → mensaje genérico (EX-01.1); cuenta inactiva → indicar contacto con el administrador (EX-01.2); cuenta bloqueada → mostrar tiempo restante (EX-01.3); error del sistema → mensaje de reintento conservando el correo (EX-01.4).
- **Postcondición:** sesión iniciada y último acceso actualizado.
- **Requisitos relacionados:** RF-01, RF-02, RNF-11, RNF-13, RD-03, RD-12.

**CU-24: Registrar entrada de mercancía**

- **Actor principal:** Administrador, Encargado de inventario u Operador.
- **Precondiciones:** sesión iniciada con negocio activo; existen proveedor, producto y almacén activos; el rol tiene permiso de entradas.
- **Flujo principal:** (1) pulsa «Registrar entrada»; (2) el sistema muestra el formulario; (3) elige proveedor, producto y almacén de destino e ingresa cantidad, costo unitario, fecha y observaciones; (4) pulsa «Registrar entrada»; (5) el sistema crea el movimiento con número consecutivo, suma las existencias, evalúa alertas y registra la bitácora; (6) muestra el detalle del movimiento con mensaje de éxito.
- **Flujos alternativos y excepciones:** campos obligatorios vacíos, cantidad inválida o fecha futura → error en el campo y no se guarda (EX-24.1 a EX-24.3); error de base de datos → se revierte la transacción (EX-24.4); cancelar → regresa al historial (EX-24.5).
- **Postcondición:** existencias incrementadas y movimiento MOV-XXXX en estado Completado.
- **Requisitos relacionados:** RF-33, RF-35, RF-55, RNF-09, RNF-16, RD-06, RD-07.

**CU-25: Registrar salida de mercancía**

- **Actor principal:** Administrador, Encargado, Operador o Vendedor / Cajero.
- **Precondiciones:** sesión iniciada con negocio activo; el producto tiene existencias; el rol tiene permiso de salidas.
- **Flujo principal:** (1) pulsa «Registrar salida»; (2) el sistema muestra el formulario; (3) elige producto y almacén de origen e ingresa cantidad, motivo, fecha y observaciones; (4) pulsa «Registrar salida»; (5) el sistema valida las existencias, crea el movimiento, descuenta y evalúa alertas; (6) muestra el detalle con mensaje de éxito.
- **Flujos alternativos y excepciones:** existencias insuficientes → «Solo hay N unidades disponibles» y no se guarda (EX-25.1); producto agotado → no se permite continuar (EX-25.2); rol sin permiso → opción oculta y acceso denegado en el servidor (EX-25.3); error del sistema → se revierte la operación (EX-25.4).
- **Postcondición:** existencias descontadas y alerta generada si quedan en o bajo el mínimo.
- **Requisitos relacionados:** RF-34, RF-35, RF-11, RF-55, RNF-14, RNF-16, RN-07, RN-11.

## 5. Trazabilidad de requisitos

La tabla relaciona cada historia de usuario (y su caso de uso homónimo) con los requisitos funcionales que cubre, las pantallas del prototipo y las tablas del modelo de datos. Los 55 RF quedan cubiertos por al menos una historia. En el SDD esta matriz se extiende con los componentes de diseño y en el plan de pruebas con los casos de prueba.

| HU / CU | RF | Pantallas | Tablas |
| --- | --- | --- | --- |
| 01 | RF-01, RF-02 | index.html, login.html | usuario, usuario\_negocio |
| 02 | RF-03 | login.html (ventana modal) | usuario, recuperacion\_contrasena |
| 03 | RF-04, RF-05, RF-07 | select-business.html, menú de usuario | negocio, usuario\_negocio, rol |
| 04 | RF-06 | menú de usuario, profile.html, login.html | usuario |
| 05 | RF-08, RF-09, RF-10 | dashboard.html, dashboard-super.html, dashboard-vet.html | producto, existencia, movimiento, bitacora\_actividad |
| 06 | RF-11 | campana de la barra superior | notificacion, producto, existencia |
| 07 | RF-13, RF-17 | products.html, products-super.html, products-vet.html | producto, categoria, proveedor, existencia |
| 08 | RF-12, RF-55 | product-create.html | producto, categoria, proveedor, unidad\_medida, bitacora\_actividad |
| 09 | RF-14, RF-17 | product-detail.html | producto, existencia, movimiento\_detalle |
| 10 | RF-15, RF-55 | product-edit.html | producto, bitacora\_actividad |
| 11 | RF-16, RF-55 | products.html (ventana modal) | producto, bitacora\_actividad |
| 12 | RF-19 | categories.html, categories-super.html, categories-vet.html | categoria, producto |
| 13 | RF-18, RF-55 | category-create.html | categoria, bitacora\_actividad |
| 14 | RF-20, RF-21, RF-55 | category-edit.html, categories.html | categoria, producto, bitacora\_actividad |
| 15 | RF-23, RF-24 | suppliers.html, supplier-detail.html | proveedor, producto |
| 16 | RF-22, RF-55 | supplier-create.html | proveedor, bitacora\_actividad |
| 17 | RF-25, RF-55 | suppliers.html, supplier-detail.html | proveedor, producto, bitacora\_actividad |
| 18 | RF-27, RF-28 | warehouses.html, warehouse-detail.html | almacen, existencia, movimiento |
| 19 | RF-26, RF-55 | warehouse-create.html | almacen, usuario, bitacora\_actividad |
| 20 | RF-29, RF-55 | warehouses.html, warehouse-detail.html | almacen, existencia, bitacora\_actividad |
| 21 | RF-30, RF-17 | stock.html | existencia, producto, almacen, categoria |
| 22 | RF-31 | stock-detail.html | existencia, almacen, producto |
| 23 | RF-32, RF-35, RF-55 | adjustment.html | movimiento, movimiento\_detalle, motivo\_movimiento, existencia |
| 24 | RF-33, RF-35, RF-55 | entry-create.html | movimiento, movimiento\_detalle, existencia, proveedor, producto, almacen |
| 25 | RF-34, RF-35, RF-55 | exit-create.html | movimiento, movimiento\_detalle, motivo\_movimiento, existencia |
| 26 | RF-36, RF-38 | movements.html | movimiento, movimiento\_detalle, usuario, almacen |
| 27 | RF-37 | movement-detail.html | movimiento, movimiento\_detalle, usuario, proveedor, almacen |
| 28 | RF-40 | users.html, user-detail.html | usuario, usuario\_negocio, rol |
| 29 | RF-39, RF-55 | user-create.html | usuario, usuario\_negocio, rol, bitacora\_actividad |
| 30 | RF-41, RF-42, RF-55 | user-edit.html, users.html | usuario, usuario\_negocio, bitacora\_actividad |
| 31 | RF-43 | roles.html, role-detail.html | rol, rol\_permiso, permiso, usuario\_negocio |
| 32 | RF-44, RF-46, RF-55 | role-create.html | rol, bitacora\_actividad |
| 33 | RF-45, RF-07, RF-55 | role-permissions.html | rol\_permiso, permiso, rol, bitacora\_actividad |
| 34 | RF-47, RF-48, RF-49, RF-50 | reports.html | producto, existencia, movimiento, movimiento\_detalle, categoria, almacen |
| 35 | RF-51 | reports.html | producto, existencia, movimiento |
| 36 | RF-52, RF-53, RF-55 | settings.html | negocio, tipo\_negocio, bitacora\_actividad |
| 37 | RF-54 | profile.html | usuario, usuario\_negocio, rol, negocio |

## 6. Apéndices

### 6.1 Prototipos de interfaz

El prototipo del Taller N.º 9 contiene 41 pantallas HTML5 con tres hojas de estilo CSS3 (`variables.css`, `main.css`, `responsive.css`). Su distribución por módulo es:

| Módulo | Pantallas |
| --- | --- |
| Inicio y autenticación | 3 |
| Dashboard (tienda, supermercado, veterinaria) | 3 |
| Productos | 6 |
| Categorías | 5 |
| Proveedores | 3 |
| Almacenes | 3 |
| Inventario | 3 |
| Movimientos | 4 |
| Usuarios | 4 |
| Roles y permisos | 4 |
| Reportes | 1 |
| Configuración | 1 |
| Perfil | 1 |

El código fuente está en https://github.com/cicada-g/inventory-manager y las capturas y el flujo de navegación están en el Entregable del Taller N.º 9 y en el Parcial 1.

### 6.2 Glosario

Los términos del dominio y las siglas se definen en la sección 1.6.

### 6.3 Puntos abiertos detectados al consolidar los documentos

Al cruzar requisitos, historias, prototipo y modelo de datos se encontraron los siguientes puntos que el equipo debe decidir antes de la implementación:

| N.º | Punto | Impacto |
| --- | --- | --- |
| 1 | RNF-13 exige bloquear la cuenta tras 5 intentos fallidos, pero el script SQL actual no tiene columnas para guardar intentos ni fin de bloqueo. | Se añadió RD-12; falta agregarlo al esquema. |
| 2 | Existe la alerta «traslado pendiente» y el tipo TRASLADO en el modelo, pero ninguna historia permite crear un traslado (RF-38 solo lo visualiza). | Definir si se agrega una historia de traslados o se deja fuera de alcance. |
| 3 | RF-55 registra la bitácora, pero no hay pantalla ni historia para consultarla. | Decidir si se agrega la pantalla o se consulta directamente en la base de datos. |
| 4 | RN-06 anula movimientos con un movimiento contrario, mientras el modelo incluye el estado ANULADO. | Unificar el criterio de anulación. |
| 5 | RNF-04 exige fechas AAAA-MM-DD, pero los campos de fecha del prototipo muestran el formato del navegador (11/11/2026). | Ajustar el formato o la redacción del requisito. |
| 6 | La regla RN-32.3 permite eliminar roles personalizados sin usuarios, pero no existe historia ni pantalla para hacerlo. | Agregar la acción o retirar la regla. |
| 7 | `notificacion.leida` es única por negocio, no por usuario: si una persona la lee, desaparece para las demás. | Decidir si se requiere una tabla de lectura por usuario. |
