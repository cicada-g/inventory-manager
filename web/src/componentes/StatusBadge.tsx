import { etiquetaEstadoStock } from '../api/formato';

/** Etiqueta de estado con los colores del prototipo (badge ok / warn / err). */
export function StatusBadge({ estado }: { estado: string }) {
  if (estado === 'DISPONIBLE' || estado === 'ACTIVO' || estado === 'COMPLETADO') {
    return <span className="badge ok">{estado === 'ACTIVO' ? 'Activo' : estado === 'COMPLETADO' ? 'Completado' : 'Disponible'}</span>;
  }
  if (estado === 'STOCK_BAJO' || estado === 'PENDIENTE') {
    return <span className="badge warn">{estado === 'PENDIENTE' ? 'Pendiente' : etiquetaEstadoStock(estado)}</span>;
  }
  if (estado === 'AGOTADO' || estado === 'INACTIVO' || estado === 'ANULADO') {
    return <span className="badge err">{estado === 'INACTIVO' ? 'Inactivo' : estado === 'ANULADO' ? 'Anulado' : 'Agotado'}</span>;
  }
  return <span className="badge">{estado}</span>;
}
