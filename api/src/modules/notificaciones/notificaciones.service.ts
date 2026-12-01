import { EntityManager } from 'typeorm';

/**
 * Alertas de stock bajo y agotado (RF-11, RN-11).
 *
 * Reglas:
 *  · solo si el negocio tiene las alertas activadas;
 *  · no se duplica una alerta no leida del mismo producto y tipo;
 *  · la alerta se apaga cuando el stock vuelve a estar por encima del minimo.
 */
export class NotificacionesService {
  async evaluar(
    manager: EntityManager,
    negocioId: number,
    producto: { id: number; nombre: string; stockMinimo: number },
    total: number,
  ): Promise<void> {
    const alertasActivas = await manager.query(
      'SELECT alerta_stock_bajo AS activas FROM negocio WHERE id = ?',
      [negocioId],
    );
    const fila = Array.isArray(alertasActivas) ? alertasActivas[0] : alertasActivas;
    if (!fila || Number(fila.activas) !== 1) {
      return;
    }

    const tipo = total <= 0 ? 'AGOTADO' : total <= producto.stockMinimo ? 'STOCK_BAJO' : null;

    if (!tipo) {
      // el stock se recupero: se apagan las alertas que ya no aplican
      await manager.query(
        "UPDATE notificacion SET activa = 0 WHERE negocio_id = ? AND producto_id = ? AND tipo IN ('STOCK_BAJO','AGOTADO') AND activa = 1",
        [negocioId, producto.id],
      );
      return;
    }

    // no duplicar una alerta no leida del mismo producto y tipo
    const existentes = await manager.query(
      "SELECT n.id FROM notificacion n " +
        'LEFT JOIN notificacion_lectura nl ON nl.notificacion_id = n.id ' +
        "WHERE n.negocio_id = ? AND n.producto_id = ? AND n.tipo = ? AND n.activa = 1 " +
        'AND nl.notificacion_id IS NULL LIMIT 1',
      [negocioId, producto.id, tipo],
    );

    if (existentes && existentes.length > 0) {
      return;
    }

    const mensaje =
      total <= 0
        ? producto.nombre + ' esta agotado'
        : producto.nombre + ' tiene stock bajo (' + total + ' unidades)';

    await manager.query(
      'INSERT INTO notificacion (negocio_id, tipo, producto_id, mensaje, activa) VALUES (?, ?, ?, ?, 1)',
      [negocioId, tipo, producto.id, mensaje],
    );
  }
}
