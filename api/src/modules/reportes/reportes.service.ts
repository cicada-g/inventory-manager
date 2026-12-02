import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { RequestContext } from '../../common/contexto/request-context';
import { normalizarFecha } from '../../common/domain/fechas';
import { FiltrosReporteDto } from './dto/filtros-reporte.dto';

/**
 * Escapa un valor para incrustarlo en el SQL. Los filtros llegan validados por
 * class-validator (numeros, fechas ISO y enums), pero escapar es barato y evita
 * depender de esa suposicion.
 */
function q(valor: string): string {
  return "'" + valor.replace(/'/g, "''") + "'";
}

export type FormatoReporte = 'inventario' | 'stock-bajo' | 'movimientos' | 'entradas-salidas';

export interface Reporte {
  titulo: string;
  columnas: string[];
  filas: (string | number)[][];
}

/**
 * Reportes filtrados y exportacion (RF-47 a RF-51, M-11, AD-11, T-04).
 *
 * El reporte se calcula UNA vez y se presenta en tres formatos: el JSON que
 * ve la pantalla, el PDF y el Excel. Por construccion, lo exportado es
 * exactamente lo que el usuario filtra (criterio de salida de la Fase 4).
 *
 * El archivo se genera en el servidor, no en el navegador: asi el permiso de
 * exportacion se valida en el servidor (RNF-14) y el nombre del archivo
 * incluye el negocio, la fecha y el usuario (RN-35.3).
 */
@Injectable()
export class ReportesService {
  constructor(private readonly dataSource: DataSource) {}

  async inventario(negocioId: number, filtros: FiltrosReporteDto): Promise<Reporte> {
    const filas = await this.dataSource.query(
      'SELECT p.sku, p.nombre AS producto, c.nombre AS categoria, a.nombre AS almacen, ' +
        'e.cantidad_actual AS cantidad, p.stock_minimo, p.precio_compra, ' +
        '(e.cantidad_actual * p.precio_compra) AS valor, ' +
        "CASE WHEN e.cantidad_actual = 0 THEN 'AGOTADO' " +
        "WHEN e.cantidad_actual <= p.stock_minimo THEN 'STOCK_BAJO' ELSE 'DISPONIBLE' END AS estado " +
        'FROM existencia e ' +
        'JOIN producto p ON p.id = e.producto_id ' +
        'JOIN categoria c ON c.id = p.categoria_id ' +
        'JOIN almacen a ON a.id = e.almacen_id ' +
        'WHERE e.negocio_id = ? AND p.estado = \'ACTIVO\' ' +
        this.condicionesInventario(filtros) +
        'ORDER BY p.nombre, a.nombre' + this.limiteSql(filtros),
      [negocioId],
    );

    return {
      titulo: 'Reporte general de inventario',
      columnas: ['SKU', 'Producto', 'Categoria', 'Almacen', 'Cantidad', 'Minimo', 'Estado', 'Valor'],
      filas: (Array.isArray(filas) ? filas : []).map((f) => [
        String(f.sku),
        String(f.producto),
        String(f.categoria ?? ''),
        String(f.almacen ?? ''),
        Number(f.cantidad),
        Number(f.stock_minimo),
        String(f.estado),
        Number(f.valor),
      ]),
    };
  }

  async stockBajo(negocioId: number, filtros: FiltrosReporteDto): Promise<Reporte> {
    const filas = await this.dataSource.query(
      'SELECT p.sku, p.nombre AS producto, c.nombre AS categoria, ' +
        'COALESCE(SUM(e.cantidad_actual), 0) AS existencias, p.stock_minimo, ' +
        '(p.stock_minimo - COALESCE(SUM(e.cantidad_actual), 0)) AS deficit ' +
        'FROM producto p ' +
        'JOIN categoria c ON c.id = p.categoria_id ' +
        'LEFT JOIN existencia e ON e.producto_id = p.id AND e.negocio_id = p.negocio_id ' +
        'WHERE p.negocio_id = ? AND p.estado = \'ACTIVO\' ' +
        (filtros.categoriaId ? 'AND p.categoria_id = ? ' : '') +
        'GROUP BY p.id, p.sku, p.nombre, c.nombre, p.stock_minimo ' +
        'HAVING COALESCE(SUM(e.cantidad_actual), 0) <= p.stock_minimo ' +
        'ORDER BY deficit DESC, p.nombre' + this.limiteSql(filtros),
      filtros.categoriaId ? [negocioId, filtros.categoriaId] : [negocioId],
    );

    return {
      titulo: 'Productos con stock bajo y agotados',
      columnas: ['SKU', 'Producto', 'Categoria', 'Existencias', 'Minimo', 'Deficit', 'Estado'],
      filas: (Array.isArray(filas) ? filas : []).map((f) => [
        String(f.sku),
        String(f.producto),
        String(f.categoria ?? ''),
        Number(f.existencias),
        Number(f.stock_minimo),
        Number(f.deficit),
        Number(f.existencias) === 0 ? 'AGOTADO' : 'STOCK_BAJO',
      ]),
    };
  }

  async movimientos(negocioId: number, filtros: FiltrosReporteDto): Promise<Reporte> {
    const filas = await this.dataSource.query(
      "SELECT m.numero, m.tipo, DATE_FORMAT(m.fecha, '%Y-%m-%d') AS fecha, " +
        'p.nombre AS producto, a.nombre AS almacen, ' +
        'd.cantidad, m.costo_total, u.nombre AS responsable, m.estado ' +
        'FROM movimiento m ' +
        'LEFT JOIN movimiento_detalle d ON d.movimiento_id = m.id ' +
        'LEFT JOIN producto p ON p.id = d.producto_id ' +
        'LEFT JOIN almacen a ON a.id = d.almacen_id ' +
        'LEFT JOIN usuario u ON u.id = m.usuario_id ' +
        'WHERE m.negocio_id = ? ' +
        this.condicionesMovimientos(filtros) +
        'ORDER BY m.fecha DESC, m.id DESC' + this.limiteSql(filtros),
      [negocioId],
    );

    return {
      titulo: 'Historial de operaciones',
      columnas: ['Numero', 'Tipo', 'Fecha', 'Producto', 'Almacen', 'Cantidad', 'Costo', 'Responsable', 'Estado'],
      filas: (Array.isArray(filas) ? filas : []).map((f) => [
        String(f.numero),
        String(f.tipo),
        String(f.fecha),
        String(f.producto ?? ''),
        String(f.almacen ?? ''),
        Number(f.cantidad ?? 0),
        Number(f.costo_total ?? 0),
        String(f.responsable ?? ''),
        String(f.estado),
      ]),
    };
  }

  async entradasSalidas(negocioId: number, filtros: FiltrosReporteDto): Promise<Reporte> {
    const filas = await this.dataSource.query(
      "SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes, " +
        "SUM(CASE WHEN tipo = 'ENTRADA' THEN 1 ELSE 0 END) AS entradas, " +
        "SUM(CASE WHEN tipo = 'SALIDA' THEN 1 ELSE 0 END) AS salidas, " +
        "SUM(CASE WHEN tipo = 'AJUSTE' THEN 1 ELSE 0 END) AS ajustes " +
        "FROM movimiento WHERE negocio_id = ? AND estado = 'COMPLETADO' " +
        this.condicionesMovimientos(filtros, true) +
        'GROUP BY mes ORDER BY mes' + this.limiteSql(filtros),
      [negocioId],
    );

    return {
      titulo: 'Entradas versus salidas',
      columnas: ['Mes', 'Entradas', 'Salidas', 'Ajustes', 'Diferencia'],
      filas: (Array.isArray(filas) ? filas : []).map((f) => [
        String(f.mes),
        Number(f.entradas ?? 0),
        Number(f.salidas ?? 0),
        Number(f.ajustes ?? 0),
        Number(f.entradas ?? 0) - Number(f.salidas ?? 0),
      ]),
    };
  }

  async obtener(
    reporte: FormatoReporte,
    negocioId: number,
    filtros: FiltrosReporteDto,
  ): Promise<Reporte> {
    switch (reporte) {
      case 'inventario': return this.inventario(negocioId, filtros);
      case 'stock-bajo': return this.stockBajo(negocioId, filtros);
      case 'movimientos': return this.movimientos(negocioId, filtros);
      case 'entradas-salidas': return this.entradasSalidas(negocioId, filtros);
      default:
        throw new AppError(CodigoError.VALIDACION, 'El reporte solicitado no existe.', 400);
    }
  }

  // -----------------------------------------------------------------
  // Exportacion (RF-51, AD-11, T-04)
  // -----------------------------------------------------------------
  async exportar(
    reporte: FormatoReporte,
    formato: 'pdf' | 'xlsx',
    negocioId: number,
    filtros: FiltrosReporteDto,
    contexto: RequestContext,
  ): Promise<{ nombreArchivo: string; buffer: Buffer; contentType: string }> {
    const datos = await this.obtener(reporte, negocioId, filtros);
    const nombreArchivo = this.nombreArchivo(reporte, formato, contexto);

    if (formato === 'xlsx') {
      return { nombreArchivo, buffer: await this.exportarExcel(datos), contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
    }

    return { nombreArchivo, buffer: await this.exportarPdf(datos, contexto), contentType: 'application/pdf' };
  }

  private async exportarExcel(datos: Reporte): Promise<Buffer> {
    const libro = new ExcelJS.Workbook();
    libro.creator = 'Inventory Manager';
    libro.created = new Date();

    const hoja = libro.addWorksheet(datos.titulo.slice(0, 28));
    hoja.columns = datos.columnas.map((columna) => ({ header: columna, key: columna, width: Math.max(14, columna.length + 4) }));

    hoja.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hoja.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    hoja.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    hoja.getRow(1).height = 22;

    for (const fila of datos.filas) {
      const objeto: Record<string, string | number> = {};
      datos.columnas.forEach((columna, indice) => {
        objeto[columna] = fila[indice];
      });
      hoja.addRow(objeto);
    }

    hoja.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: datos.columnas.length },
    };

    const buffer = await libro.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private async exportarPdf(datos: Reporte, contexto: RequestContext): Promise<Buffer> {
    const documento = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const trozos: Buffer[] = [];
    documento.on('data', (trozo: Buffer) => trozos.push(trozo));

    const anchoUtil = documento.page.width - 72;
    const anchoColumna = anchoUtil / datos.columnas.length;

    documento.fontSize(16).text(datos.titulo);
    documento
      .fontSize(9)
      .fillColor('#64748B')
      .text(
        'Negocio: ' + (contexto.negocioNombre ?? 'sin nombre') +
          '  ·  Usuario: ' + contexto.nombreCompleto +
          '  ·  Generado: ' + new Date().toISOString().slice(0, 19).replace('T', ' '),
      );
    documento.moveDown(0.8);

    // encabezado de la tabla
    const yEncabezado = documento.y;
    documento.rect(36, yEncabezado, anchoUtil, 20).fill('#1E293B');
    documento.fillColor('#FFFFFF').fontSize(8);
    datos.columnas.forEach((columna, indice) => {
      documento.text(columna, 40 + indice * anchoColumna, yEncabezado + 6, {
        width: anchoColumna - 6,
        lineBreak: false,
        ellipsis: true,
      });
    });

    documento.y = yEncabezado + 20;
    documento.fillColor('#0F172A').fontSize(8);

    for (const fila of datos.filas) {
      if (documento.y > documento.page.height - 50) {
        documento.addPage();
        documento.y = 40;
      }
      const y = documento.y;
      datos.columnas.forEach((valor, indice) => {
        documento.text(String(valor), 40 + indice * anchoColumna, y + 4, {
          width: anchoColumna - 6,
          lineBreak: false,
          ellipsis: true,
        });
      });
      documento.moveDown(0.55);
    }

    documento
      .fontSize(8)
      .fillColor('#64748B')
      .text('Inventory Manager · ' + datos.filas.length + ' registro(s)', 36, documento.page.height - 40, {
        width: anchoUtil,
        align: 'right',
      });

    documento.end();

    return new Promise<Buffer>((resolver) => {
      documento.on('end', () => resolver(Buffer.concat(trozos)));
    });
  }

  /** RN-35.3: el nombre del archivo lleva el negocio, la fecha y el usuario. */
  private nombreArchivo(
    reporte: FormatoReporte,
    formato: 'pdf' | 'xlsx',
    contexto: RequestContext,
  ): string {
    const negocio = (contexto.negocioNombre ?? 'negocio')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase();
    const usuario = contexto.correo.split('@')[0].replace(/[^a-zA-Z0-9]+/g, '_');
    const fecha = new Date().toISOString().slice(0, 10);
    return 'reporte_' + reporte + '_' + negocio + '_' + fecha + '_' + usuario + '.' + formato;
  }

  private limiteSql(filtros: FiltrosReporteDto): string {
    return filtros.limite ? ' LIMIT ' + Number(filtros.limite) : '';
  }

  private condicionesInventario(filtros: FiltrosReporteDto): string {
    const condiciones: string[] = [];
    if (filtros.categoriaId) {
      condiciones.push('AND p.categoria_id = ' + Number(filtros.categoriaId));
    }
    if (filtros.almacenId) {
      condiciones.push('AND e.almacen_id = ' + Number(filtros.almacenId));
    }
    return condiciones.join(' ');
  }

  private condicionesMovimientos(filtros: FiltrosReporteDto, soloCompletados = false): string {
    const condiciones: string[] = [];
    if (filtros.fechaDesde) {
      condiciones.push('AND fecha >= ' + q(normalizarFecha(filtros.fechaDesde)));
    }
    if (filtros.fechaHasta) {
      condiciones.push('AND fecha <= ' + q(normalizarFecha(filtros.fechaHasta)));
    }
    if (filtros.tipoMovimiento) {
      condiciones.push('AND tipo = ' + q(filtros.tipoMovimiento));
    }
    if (filtros.categoriaId) {
      condiciones.push('AND d.producto_id IN (SELECT id FROM producto WHERE categoria_id = ' + Number(filtros.categoriaId) + ')');
    }
    if (filtros.almacenId) {
      condiciones.push('AND d.almacen_id = ' + Number(filtros.almacenId));
    }
    return condiciones.join(' ');
  }
}
