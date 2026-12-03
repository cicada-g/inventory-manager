# Manual de uso

**Inventory Manager** · TdeA · Ingeniería de Software II · 02/12/2026

Guía de los cinco roles del sistema, pensada para que un negocio sin personal técnico pueda usarlo desde el primer día.

---

## 1. Empezar

1. Abre la dirección del sistema.
2. Escribe tu correo y tu contraseña. Si marcas **Recordar sesión**, la sesión dura 7 días; si no, 30 minutos de inactividad.
3. Si perteneces a más de un negocio, elige con cuál vas a trabajar. Puedes cambiar de negocio en cualquier momento desde la barra superior, sin cerrar sesión.

> Cada negocio tiene sus datos, sus usuarios y sus roles completamente separados. Lo que hagas en uno no aparece en otro.

## 2. El tablero

| Indicador | Qué significa |
| --- | --- |
| Total de productos | productos activos del negocio |
| Disponibles | por encima del stock mínimo |
| Stock bajo | iguales o por debajo del stock mínimo |
| Agotados | sin existencias |
| Valor del inventario | existencias por precio de compra |

Debajo hay la gráfica de **entradas y salidas de los últimos seis meses**, los accesos rápidos, los productos con existencias bajas y los últimos movimientos.

## 3. Registrar productos

**Productos → + Registrar producto**.

| Campo | Nota |
| --- | --- |
| Nombre | lo que el personal reconocerá |
| SKU | código interno, **único dentro del negocio** |
| Categoría, proveedor, unidad | deben estar activos |
| Precio de compra y de venta | el de venta no puede ser menor que el de compra |
| Stock mínimo y máximo | el máximo no puede ser menor que el mínimo |

Un producto nuevo **arranca sin existencias**. Para darle stock, registra una entrada.

## 4. Registrar entradas

**Movimientos → + Entrada**. Necesitas el proveedor, el producto, el almacén de destino, la cantidad, el costo unitario y la fecha.

El movimiento recibe un número consecutivo (`MOV-0001`) y las existencias se suman en el acto. Si la fecha está en el futuro, el sistema la rechaza.

## 5. Registrar salidas

**Movimientos → + Salida**. Elige producto, almacén de origen, cantidad, motivo y fecha.

Si no hay existencias suficientes, el sistema lo dice y **no guarda nada**:

> Solo hay 30 unidades disponibles.

Las salidas son irreversibles: si te equivocaste, se **anula** el movimiento (no se borra) y el sistema crea el movimiento contrario. La anulación también se rechaza si al revés dejaría el inventario en negativo.

## 6. Ajustar el inventario

**Inventario → + Aplicar ajuste**. Se usa cuando el conteo físico no coincide con el sistema.

| Tipo | Cuándo |
| --- | --- |
| Aumento | hay más de lo que el sistema registra |
| Disminución | hay menos (merma, producto vencido, error de registro) |

El ajuste guarda **la existencia previa**, así que siempre se puede saber de dónde salió la diferencia.

## 7. Consultar y exportar

**Reportes** ofrece cuatro reportes: inventario, stock bajo y agotados, historial de operaciones y entradas contra salidas. Todos aceptan filtros de fechas, categoría, almacén y tipo de movimiento.

**Exportar PDF** y **Exportar Excel** generan el archivo en el servidor con **exactamente** los datos que estás viendo. El nombre del archivo incluye el negocio, la fecha y el usuario.

## 8. Usuarios y roles

**Administración → Usuarios**: alta, edición y desactivación. El usuario se vincula a **este** negocio con un rol.

> El último administrador activo no se puede desactivar ni cambiar de rol: si no, el negocio se quedaría sin quien lo administre.

**Roles y permisos** permite ver la matriz de permisos de cada rol. Los cinco roles predeterminados no se pueden eliminar; los que crees tú, sí, siempre que no tengan usuarios.

## 9. Desactivar no es borrar

Nada se borra en este sistema. Un registro desactivado:

- deja de aparecer en los listados y no admite movimientos nuevos;
- **conserva todo su historial** (movimientos, auditoría);
- se puede reactivar en cualquier momento.

## 10. Preguntas frecuentes

| Pregunta | Respuesta |
| --- | --- |
| ¿Se puede recuperar lo borrado? | Nunca se borra: se desactiva y se reactiva |
| ¿Quién ve mis movimientos? | Solo los usuarios de ese mismo negocio |
| ¿Qué pasa si me equivoco en una salida? | Se anula el movimiento; queda la traza de ambos |
| ¿El sistema avisa si algo se acaba? | Sí: la campana muestra stock bajo y agotados |
| ¿Puedo tener varios negocios? | Sí, con un rol distinto en cada uno |
