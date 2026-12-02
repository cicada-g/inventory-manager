/**
 * Formatos de la interfaz.
 *
 * La moneda es el peso colombiano con el punto de miles: $ 18.450.000 (RNF-04).
 * Las fechas siempre en AAAA-MM-DD, nunca en el formato del navegador.
 */
export function formatearMoneda(valor: number | string | null | undefined): string {
  const numero = Number(valor ?? 0);
  if (!Number.isFinite(numero)) {
    return '$ 0';
  }
  return '$ ' + numero.toLocaleString('es-CO', { maximumFractionDigits: 0 });
}

export function formatearNumero(valor: number | string | null | undefined): string {
  const numero = Number(valor ?? 0);
  return Number.isFinite(numero) ? numero.toLocaleString('es-CO') : '0';
}

/** Valida una fecha en formato AAAA-MM-DD y que exista de verdad. */
export function esFechaValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia
  );
}

export function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

export function iniciales(nombre: string): string {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('');
}

/** Etiqueta legible de un estado de existencia. */
export function etiquetaEstadoStock(estado: string): string {
  if (estado === 'AGOTADO') return 'Agotado';
  if (estado === 'STOCK_BAJO') return 'Stock bajo';
  return 'Disponible';
}
