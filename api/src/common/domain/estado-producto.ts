/**
 * Estado del producto segun sus existencias (RN-01).
 *
 *   Agotado   : las existencias son 0
 *   Stock bajo: las existencias son menores o iguales al stock minimo
 *   Disponible: en los demas casos
 *
 * El estado NO se guarda en la tabla producto (AD-09): se calcula en la
 * consulta. Guardarlo allowe que las existencias y la etiqueta se contradigan.
 */
export type EstadoProducto = 'DISPONIBLE' | 'STOCK_BAJO' | 'AGOTADO';

export function calcularEstadoProducto(total: number, stockMinimo: number): EstadoProducto {
  if (total <= 0) {
    return 'AGOTADO';
  }
  if (total <= stockMinimo) {
    return 'STOCK_BAJO';
  }
  return 'DISPONIBLE';
}
