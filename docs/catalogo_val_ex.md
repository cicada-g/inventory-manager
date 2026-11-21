# Catálogo consolidado de validaciones y excepciones (VAL / EX)

**Inventory Manager** · TdeA · Ingeniería de Software II
**Fecha:** 21 de noviembre de 2026

---

## Por qué existe este documento

El SRS §4.3 dice que «las fichas completas, con reglas de negocio, validaciones y excepciones, están en el Parcial 1». **El Parcial 1 no está disponible** (no está en el repositorio público del equipo y no fue entregado a esta revisión).

Este documento hace tres cosas:

1. **Consolida** los 19 códigos EX/VAL que sí están descritos dentro del SRS y el SDD, con el código HTTP y el mensaje esperados.
2. **Marca** los que solo se mencionan por rango o por referencia, para que sepidan al docente.
3. **Deja la plantilla lista** para que cada HU se complete sin Starting from zero.

> **Regla de trabajo hasta tener el Parcial 1:** una VAL/EX que no esté en este documento **no se implementa por intuición**. Se implementa la que exista aquí, y si la historia necesita una que falta, se deja el caso de prueba marcado como `PENDIENTE-PARCIAL1` y se pregunta. Inventar un mensaje de error diferente al del Parcial 1 significa que el código no coincide con el documento que evalúa el docente.

---

## 1. Códigos documentados en SRS y SDD

### CU-01 · Iniciar sesión (HU-01)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-01.1` | Credenciales incorrectas | Mensaje genérico, sin revelar cuál dato falló | 401 | SRS §4.4 / RF-02 |
| `EX-01.2` | Cuenta inactiva | Indicar contacto con el administrador | 403 | SRS §4.4 |
| `EX-01.3` | Cuenta bloqueada | Mostrar el tiempo restante de bloqueo | 423 | SRS §4.4 / RNF-13 |
| `EX-01.4` | Error del sistema | Mensaje de reintento conservando el correo escrito | 500 | SRS §4.4 |
| `EX-02.1` | Abuso de peticiones en login o recuperación | Respuesta idéntica exista o no la cuenta; límite por IP | 429 | SDD §4.4 |

### CU-02 · Recuperar contraseña (HU-02)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `RN-14` | Enlace de recuperación | Expira a los 30 minutos, se usa una sola vez y la nueva contraseña no puede ser igual a la anterior | — | SRS §3.5 |

### CU-08 · Registrar producto (HU-08)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-08.1` | SKU duplicado en el negocio | Conflicto con datos existentes | 409 | SDD §4.5 |
| `EX-08.2` | Regla de negocio incumplida al crear (p. ej. precio de venta < precio de compra, stock máximo < mínimo) | Error de regla de negocio | 422 | SDD §4.5 / RD-05 |
| `VAL-08.7` | Carga de imagen del producto | Solo JPG o PNG, máximo 2 MB, validando el tipo real del archivo | 400 | SDD §4.4 |
| `RN-28.2` | Contraseña de usuario | Hash bcrypt, nunca devuelta ni registrada | — | SDD §4.4 |

### CU-09 · Consultar detalle de producto (HU-09)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-09.1` | Recurso inexistente o de otro negocio | No encontrado (no se distingue de "no existe") | 404 | SDD §4.5 / RNF-15 |

### CU-10 · Editar producto (HU-10)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-10.3` | Conflicto por concurrencia o unicidad al editar | Conflicto con datos existentes | 409 | SDD §4.5 |

### CU-24 · Registrar entrada de mercancía (HU-24)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-24.1` | Campos obligatorios vacíos | Error en el campo, no se guarda | 400 | SRS §4.4 |
| `EX-24.2` | Cantidad inválida (≤ 0 o no numérica) | Error en el campo, no se guarda | 400 | SRS §4.4 *(mencionado como rango «EX-24.1 a EX-24.3»)* |
| `EX-24.3` | Fecha futura | Error en el campo, no se guarda | 400 | SRS §4.4 / RN-13 |
| `EX-24.4` | Error de base de datos | Se revierte la transacción completa | 500 | SRS §4.4 / RNF-16 |
| `EX-24.5` | El usuario cancela | Regresa al historial | — | SRS §4.4 |

### CU-25 · Registrar salida de mercancía (HU-25)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `EX-25.1` | Existencias insuficientes | «Solo hay N unidades disponibles», no se guarda | 422 | SRS §4.4 / SDD §4.3 |
| `EX-25.2` | Producto agotado | No se permite continuar | 422 | SRS §4.4 |
| `EX-25.3` | Rol sin permiso | Opción oculta en la interfaz **y** acceso denegado en el servidor | 403 | SRS §4.4 / RNF-14 |
| `EX-25.4` | Error del sistema | Se revierte la operación | 500 | SRS §4.4 / RNF-16 |

### CU-36 · Configuración del negocio (HU-36)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `VAL-36.6` | Carga del logo | Solo JPG o PNG, máximo 1 MB, validando el tipo real | 400 | SDD §4.4 |

### CU-35 · Exportar reportes (HU-35)

| Código | Situación | Respuesta esperada | HTTP | Fuente |
| --- | --- | --- | --- | --- |
| `RN-35.3` | Metadatos del archivo exportado | Nombre con el negocio, la fecha y el usuario | — | SDD §6.3 |

---

## 2. Códigos referenciados pero sin ficha

| Código | Referencia | Qué falta |
| --- | --- | --- |
| `EX-24.2` | SRS §4.4, dentro del rango «EX-24.1 a EX-24.3» | Texto explícito (se reconstruyó arriba por inferencia: cantidad inválida) |

Además, el SDD §4.5 y el SRS §4.4 mencionan códigos HTTP (400, 401, 403, 404, 409, 422, 423, 429, 500) que aplican a **todas** las historias, pero sin ficha por HU. El formato de error está definido en el SDD §4.3:

```json
{ "codigo": "EXISTENCIAS_INSUFICIENTES", "mensaje": "Solo hay 30 unidades disponibles",
  "campos": [{ "campo": "cantidad", "detalle": "Máximo 30" }] }
```

---

## 3. Qué pedir al docente (checklist de Insumos)

Esto es lo que hay que recuperar para completar el catálogo sin inventar:

| # | Insumo | Para qué | Prioridad |
| --- | --- | --- | --- |
| 1 | **Parcial 1 completo**, en especial las fichas de las 37 HU con sus `RN-xx.x`, `VAL-xx.n` y `EX-xx.n` | Tabla de arriba: faltan ~150 validaciones y excepciones de las historias que no son CU-01, 08, 09, 10, 24, 25, 35 y 36 | **Bloqueante** |
| 2 | `inventory_manager_schema.sql` original de 19 tablas | Comparar con el esquema reconstruido de 21 tablas y confirmar que no falte ninguna columna | Alta |
| 3 | `diagrama_er.svg` | Regenerar el diagrama entidad-relación a partir del esquema final | Media |
| 4 | `openapi.yaml` | Evitar duplicar el contrato de API | Media |
| 5 | Reglas de negocio por historia (`RN-xx.x`) del Parcial 1 | El SRS §3.5 solo tiene las 14 transversales; las específicas de cada HU no están | **Bloqueante** |

---

## 4. Plantilla lista para completar cada HU

Para cada historia nueva se usa esta ficha. Si el Parcial 1 llega, se reemplaza su contenido por el oficial.

```markdown
### HU-nn · Nombre de la historia

- **Actor principal:**
- **Precondiciones:**
- **Flujo principal:** (1) ... (2) ... (3) ...
- **Postcondición:**

**Validaciones (VAL)**
| Código | Campo | Regla | Mensaje al usuario | HTTP |
| --- | --- | --- | --- | --- |
| VAL-nn.1 | | | | 400 |

**Excepciones (EX)**
| Código | Situación | Comportamiento | Mensaje al usuario | HTTP |
| --- | --- | --- | --- | --- |
| EX-nn.1 | | | | 422 |

**Reglas de negocio (RN)**
| Código | Regla |
| --- | --- |
| RN-nn.1 | |

**Criterio de aceptación:** ...
```

**Convenciones que ya están fijadas por el SDD §4.5** (aplícanse aunque el Parcial 1 no arrived):

| HTTP | Cuándo se usa |
| --- | --- |
| 400 | Formato inválido en un campo (validaciones) |
| 401 | Sin sesión o credenciales incorrectas |
| 403 | Sin permiso o cuenta inactiva |
| 404 | Recurso inexistente **o de otro negocio** (aislamiento, RNF-15) |
| 409 | Conflicto con datos existentes o concurrencia |
| 422 | Regla de negocio incumplida |
| 423 | Cuenta bloqueada |
| 429 | Demasiadas peticiones |
| 500 | Error inesperado; la transacción se revierte |
