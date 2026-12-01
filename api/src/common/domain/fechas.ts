/**
 * Fechas de negocio (RNF-04: formato AAAA-MM-DD).
 *
 * La fecha de negocio es la fecha de Colombia, no la del servidor: si el
 * servidor corre en UTC, a las 8 de la noche en Bogota ya es el dia
 * siguiente para el negocio. Colombia no aplica horario de verano, asi que
 * el desfase es fijo de -5 horas.
 */
export const DESFASE_HORA_COLOMBIA = -5;

export function hoyEnColombia(): string {
  const instante = Date.now() + DESFASE_HORA_COLOMBIA * 60 * 60 * 1000;
  return new Date(instante).toISOString().slice(0, 10);
}

/** Normaliza cualquier fecha entrante a AAAA-MM-DD. */
export function normalizarFecha(fecha: string): string {
  return fecha.slice(0, 10);
}
