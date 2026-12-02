import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { hoyEnColombia } from '../../common/domain/fechas';

/**
 * Tablero de indicadores (RF-08, RF-09, RF-10).
 *
 * Las cifras se calculan sobre las existencias reales: el estado del producto
 * no se lee de una columna guardada, se deriva (AD-09). El valor del inventario
 * es la suma de existencias por precio de compra de los productos activos
 * (RN-02).
 */
@Injectable()
export class DashboardService {
  constructor(private readonly dataSource: DataSource) {}

  async indicadores(negocioId: number): Promise<Record<string, unknown>> {
    const filas = await this.dataSource.query(
      'SELECT COUNT(*) AS total_productos, ' +
        'SUM(CASE WHEN t.total = 0 THEN 1 ELSE 0 END) AS agotados, ' +
        'SUM(CASE WHEN t.total > 0 AND t.total <= t.stock_minimo THEN 1 ELSE 0 END) AS stock_bajo, ' +
        'SUM(CASE WHEN t.total > t.stock_minimo THEN 1 ELSE 0 END) AS disponibles, ' +
        'COALESCE(SUM(t.total * t.precio_compra), 0) AS valor_inventario ' +
        'FROM ( ' +
        '  SELECT p.id, p.stock_minimo, p.precio_compra, ' +
        '    COALESCE(SUM(e.cantidad_actual), 0) AS total ' +
        '  FROM producto p ' +
        '  LEFT JOIN existencia e ON e.producto_id = p.id AND e.negocio_id = p.negocio_id ' +
        '  WHERE p.negocio_id = ? AND p.estado = \'ACTIVO\' ' +
        '  GROUP BY p.id, p.stock_minimo, p.precio_compra ' +
        ') t',
      [negocioId],
    );

    const f = Array.isArray(filas) ? filas[0] : filas;

    return {
      totalProductos: Number(f?.total_productos ?? 0),
      disponibles: Number(f?.disponibles ?? 0),
      stockBajo: Number(f?.stock_bajo ?? 0),
      agotados: Number(f?.agotados ?? 0),
      valorInventario: Number(f?.valor_inventario ?? 0),
    };
  }

  /** Grafica de entradas y salidas de los ultimos seis meses (RF-09). */
  async movimientosMensuales(negocioId: number): Promise<Record<string, unknown>[]> {
    const inicio = this.haceSeisMeses();

    const filas = await this.dataSource.query(
      "SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes, " +
        "SUM(CASE WHEN tipo = 'ENTRADA' THEN 1 ELSE 0 END) AS entradas, " +
        "SUM(CASE WHEN tipo = 'SALIDA' THEN 1 ELSE 0 END) AS salidas, " +
        "SUM(CASE WHEN tipo = 'AJUSTE' THEN 1 ELSE 0 END) AS ajustes " +
        "FROM movimiento WHERE negocio_id = ? AND estado = 'COMPLETADO' AND fecha >= ? " +
        'GROUP BY mes ORDER BY mes',
      [negocioId, inicio],
    );

    return (Array.isArray(filas) ? filas : []).map((f) => ({
      mes: String(f.mes),
      entradas: Number(f.entradas ?? 0),
      salidas: Number(f.salidas ?? 0),
      ajustes: Number(f.ajustes ?? 0),
    }));
  }

  /** Ultimos movimientos del negocio (RF-10). */
  async ultimosMovimientos(negocioId: number, limite = 8): Promise<Record<string, unknown>[]> {
    const filas = await this.dataSource.query(
      "SELECT m.id, m.numero, m.tipo, m.estado, DATE_FORMAT(m.fecha, '%Y-%m-%d') AS fecha, " +
        'p.nombre AS producto, a.nombre AS almacen, d.cantidad ' +
        'FROM movimiento m ' +
        'LEFT JOIN movimiento_detalle d ON d.movimiento_id = m.id ' +
        'LEFT JOIN producto p ON p.id = d.producto_id ' +
        'LEFT JOIN almacen a ON a.id = d.almacen_id ' +
        'WHERE m.negocio_id = ? ' +
        'ORDER BY m.fecha DESC, m.id DESC LIMIT ' +
        Number(limite),
      [negocioId],
    );

    return (Array.isArray(filas) ? filas : []).map((f) => ({
      id: Number(f.id),
      numero: String(f.numero),
      tipo: String(f.tipo),
      estado: String(f.estado),
      fecha: String(f.fecha),
      producto: f.producto ?? null,
      almacen: f.almacen ?? null,
      cantidad: Number(f.cantidad ?? 0),
    }));
  }

  /** Productos con existencias bajas (RF-10). */
  async productosConExistenciasBajas(negocioId: number, limite = 8): Promise<Record<string, unknown>[]> {
    const filas = await this.dataSource.query(
      'SELECT p.id, p.nombre, p.sku, p.stock_minimo, p.precio_venta, ' +
        'COALESCE(SUM(e.cantidad_actual), 0) AS total ' +
        'FROM producto p ' +
        'LEFT JOIN existencia e ON e.producto_id = p.id AND e.negocio_id = p.negocio_id ' +
        'WHERE p.negocio_id = ? AND p.estado = \'ACTIVO\' ' +
        'GROUP BY p.id, p.nombre, p.sku, p.stock_minimo, p.precio_venta ' +
        'HAVING total <= p.stock_minimo ' +
        'ORDER BY total ASC LIMIT ' +
        Number(limite),
      [negocioId],
    );

    return (Array.isArray(filas) ? filas : []).map((f) => ({
      id: Number(f.id),
      nombre: String(f.nombre),
      sku: String(f.sku),
      stockMinimo: Number(f.stock_minimo),
      existencias: Number(f.total),
      precioVenta: Number(f.precio_venta),
      estadoStock: Number(f.total) === 0 ? 'AGOTADO' : 'STOCK_BAJO',
    }));
  }

  /** Actividad reciente: la bitacora de auditoria (RF-10, RF-55). */
  async actividadReciente(negocioId: number, limite = 8): Promise<Record<string, unknown>[]> {
    const filas = await this.dataSource.query(
      "SELECT b.id, b.accion, b.entidad, b.entidad_id, b.descripcion, b.usuario_email, " +
        "DATE_FORMAT(b.creada_en, '%Y-%m-%d %H:%i') AS creada_en " +
        'FROM bitacora_actividad b ' +
        'WHERE b.negocio_id = ? ' +
        'ORDER BY b.id DESC LIMIT ' +
        Number(limite),
      [negocioId],
    );

    return (Array.isArray(filas) ? filas : []).map((f) => ({
      id: Number(f.id),
      accion: String(f.accion),
      entidad: String(f.entidad),
      entidadId: f.entidad_id === null ? null : Number(f.entidad_id),
      descripcion: f.descripcion ?? null,
      usuario: f.usuario_email ?? null,
      fecha: f.creada_en,
    }));
  }

  /** Primera fecha de la ventana de seis meses, en fecha de Colombia. */
  private haceSeisMeses(): string {
    const hoy = hoyEnColombia();
    const [anio, mes, dia] = hoy.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1 - 5, dia));
    return fecha.toISOString().slice(0, 10);
  }
}
