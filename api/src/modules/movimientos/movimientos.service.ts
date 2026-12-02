import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AlmacenEntity } from '../../database/entities/almacen.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { MovimientoEntity } from '../../database/entities/movimiento.entity';
import { MotivoMovimientoEntity } from '../../database/entities/motivo_movimiento.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ProveedorEntity } from '../../database/entities/proveedor.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { RequestContext } from '../../common/contexto/request-context';
import { hoyEnColombia, normalizarFecha } from '../../common/domain/fechas';
import { AuditService } from '../audit/audit.service';
import { InventarioService } from '../inventario/inventario.service';
import { NotificacionesService } from '../notificaciones/notificaciones.service';
import { AjusteDto, AnularMovimientoDto, EntradaDto, SalidaDto, TipoAjuste } from './dto/movimientos.dto';

/**
 * Movimientos de inventario (RF-33 a RF-38).
 *
 * Cada operacion corre dentro de UNA transaccion que incluye:
 *   1. el numero consecutivo del negocio (bloquea la fila del negocio);
 *   2. el encabezado y el detalle del movimiento;
 *   3. el bloqueo y la actualizacion de la existencia;
 *   4. la evaluacion de alertas;
 *   5. la bitacora de auditoria.
 *
 * Si algo falla, se revierte todo: ninguna existencia cambia a medias (RNF-16).
 * El orden de bloqueos es siempre negocio -> existencias, para evitar
 * interbloqueos.
 */
@Injectable()
export class MovimientosService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly inventario: InventarioService,
    private readonly notificaciones: NotificacionesService,
    private readonly auditoria: AuditService,
  ) {}

  // -----------------------------------------------------------------
  // RF-33 · registrar entrada de mercancia
  // -----------------------------------------------------------------
  async registrarEntrada(dto: EntradaDto, contexto: RequestContext): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      const fecha = normalizarFecha(dto.fecha);
      this.verificarFechaNoFutura(fecha);

      const proveedor = await this.buscarProveedorActivo(manager, dto.proveedorId, contexto.negocioId);
      const producto = await this.buscarProductoActivo(manager, dto.productoId, contexto.negocioId);
      const almacen = await this.buscarAlmacenActivo(manager, dto.almacenId, contexto.negocioId);

      const numero = await this.siguienteNumero(manager, contexto.negocioId);
      const costoTotal = Number((dto.costoUnitario * dto.cantidad).toFixed(2));

      const movimiento = await manager.getRepository(MovimientoEntity).save({
        negocioId: contexto.negocioId,
        numero,
        tipo: 'ENTRADA',
        estado: 'COMPLETADO',
        fecha,
        proveedorId: proveedor.id,
        usuarioId: contexto.usuarioId,
        observaciones: dto.observaciones ?? null,
        costoTotal,
        movimientoAnuladoId: null,
      });

      await manager.getRepository(MovimientoDetalleEntity).save({
        movimientoId: movimiento.id,
        negocioId: contexto.negocioId,
        productoId: producto.id,
        almacenId: almacen.id,
        almacenDestinoId: null,
        cantidad: dto.cantidad,
        costoUnitario: dto.costoUnitario,
        cantidadAnterior: null,
        signo: 1,
      });

      const existencia = await this.inventario.bloquearExistencia(
        manager,
        contexto.negocioId,
        producto.id,
        almacen.id,
      );
      await this.inventario.modificarExistencia(
        manager.getRepository(ExistenciaEntity),
        existencia,
        dto.cantidad,
      );

      const total = await this.inventario.totalDelProducto(manager, contexto.negocioId, producto.id);
      await this.notificaciones.evaluar(manager, contexto.negocioId, producto, total);

      await this.auditoria.registrar(
        {
          negocioId: contexto.negocioId,
          usuarioId: contexto.usuarioId,
          usuarioEmail: contexto.correo,
          accion: 'CREAR',
          entidad: 'MOVIMIENTO',
          entidadId: movimiento.id,
          descripcion:
            'Entrada de ' + dto.cantidad + ' unidad(es) de ' + producto.nombre + ' en ' + almacen.nombre,
          datosDespues: { numero, tipo: 'ENTRADA', cantidad: dto.cantidad, existencias: total },
          ip: contexto.ip,
          userAgent: contexto.userAgent,
        },
        manager,
      );

      return this.presentarMovimiento(movimiento, {
        producto: producto.nombre,
        almacen: almacen.nombre,
        proveedor: proveedor.razonSocial,
        cantidad: dto.cantidad,
        costoUnitario: dto.costoUnitario,
        existencias: total,
      });
    });
  }

  // -----------------------------------------------------------------
  // RF-34 · registrar salida de mercancia
  // -----------------------------------------------------------------
  async registrarSalida(dto: SalidaDto, contexto: RequestContext): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      const fecha = normalizarFecha(dto.fecha);
      this.verificarFechaNoFutura(fecha);

      const producto = await this.buscarProductoActivo(manager, dto.productoId, contexto.negocioId);
      const almacen = await this.buscarAlmacenActivo(manager, dto.almacenId, contexto.negocioId);
      const motivo = await this.buscarMotivo(manager, dto.motivoId, 'SALIDA');

      const numero = await this.siguienteNumero(manager, contexto.negocioId);

      const movimiento = await manager.getRepository(MovimientoEntity).save({
        negocioId: contexto.negocioId,
        numero,
        tipo: 'SALIDA',
        estado: 'COMPLETADO',
        fecha,
        proveedorId: null,
        usuarioId: contexto.usuarioId,
        observaciones: dto.observaciones ?? null,
        costoTotal: 0,
        movimientoAnuladoId: null,
      });

      await manager.getRepository(MovimientoDetalleEntity).save({
        movimientoId: movimiento.id,
        negocioId: contexto.negocioId,
        productoId: producto.id,
        almacenId: almacen.id,
        almacenDestinoId: null,
        cantidad: dto.cantidad,
        costoUnitario: null,
        cantidadAnterior: null,
        signo: 1,
      });

      const existencia = await this.inventario.bloquearExistencia(
        manager,
        contexto.negocioId,
        producto.id,
        almacen.id,
      );

      if (existencia.cantidadActual <= 0) {
        throw new AppError(
          CodigoError.PRODUCTO_AGOTADO,
          'El producto esta agotado en ' + almacen.nombre + '.',
          422,
          [{ campo: 'cantidad', detalle: 'No hay existencias disponibles' }],
        );
      }

      if (existencia.cantidadActual < dto.cantidad) {
        throw new AppError(
          CodigoError.EXISTENCIAS_INSUFICIENTES,
          'Solo hay ' + existencia.cantidadActual + ' unidades disponibles.',
          422,
          [{ campo: 'cantidad', detalle: 'Maximo ' + existencia.cantidadActual }],
        );
      }

      await this.inventario.modificarExistencia(
        manager.getRepository(ExistenciaEntity),
        existencia,
        -dto.cantidad,
      );

      const total = await this.inventario.totalDelProducto(manager, contexto.negocioId, producto.id);
      await this.notificaciones.evaluar(manager, contexto.negocioId, producto, total);

      await this.auditoria.registrar(
        {
          negocioId: contexto.negocioId,
          usuarioId: contexto.usuarioId,
          usuarioEmail: contexto.correo,
          accion: 'CREAR',
          entidad: 'MOVIMIENTO',
          entidadId: movimiento.id,
          descripcion:
            'Salida de ' + dto.cantidad + ' unidad(es) de ' + producto.nombre + ' en ' + almacen.nombre + ' (' + motivo.nombre + ')',
          datosDespues: { numero, tipo: 'SALIDA', cantidad: dto.cantidad, existencias: total },
          ip: contexto.ip,
          userAgent: contexto.userAgent,
        },
        manager,
      );

      return this.presentarMovimiento(movimiento, {
        producto: producto.nombre,
        almacen: almacen.nombre,
        proveedor: null,
        cantidad: dto.cantidad,
        costoUnitario: null,
        existencias: total,
      });
    });
  }

  // -----------------------------------------------------------------
  // RF-32 · ajustar inventario
  // -----------------------------------------------------------------
  async registrarAjuste(dto: AjusteDto, contexto: RequestContext): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      const fecha = normalizarFecha(dto.fecha ?? hoyEnColombia());
      this.verificarFechaNoFutura(fecha);

      const producto = await this.buscarProductoActivo(manager, dto.productoId, contexto.negocioId);
      const almacen = await this.buscarAlmacenActivo(manager, dto.almacenId, contexto.negocioId);
      const motivo = await this.buscarMotivo(manager, dto.motivoId, 'AJUSTE');

      const signo = dto.tipo === TipoAjuste.AUMENTO ? 1 : -1;

      // se bloquea antes de escribir el encabezado: hace falta conocer la
      // existencia previa (RD-07) y validar que no quede negativa (RN-07)
      const existencia = await this.inventario.bloquearExistencia(
        manager,
        contexto.negocioId,
        producto.id,
        almacen.id,
      );
      const anterior = existencia.cantidadActual;

      if (signo < 0 && anterior < dto.cantidad) {
        throw new AppError(
          CodigoError.EXISTENCIAS_INSUFICIENTES,
          'Solo hay ' + anterior + ' unidades disponibles.',
          422,
          [{ campo: 'cantidad', detalle: 'Maximo ' + anterior }],
        );
      }

      const numero = await this.siguienteNumero(manager, contexto.negocioId);

      const movimiento = await manager.getRepository(MovimientoEntity).save({
        negocioId: contexto.negocioId,
        numero,
        tipo: 'AJUSTE',
        estado: 'COMPLETADO',
        fecha,
        proveedorId: null,
        usuarioId: contexto.usuarioId,
        observaciones: dto.observaciones ?? null,
        costoTotal: 0,
        movimientoAnuladoId: null,
      });

      await manager.getRepository(MovimientoDetalleEntity).save({
        movimientoId: movimiento.id,
        negocioId: contexto.negocioId,
        productoId: producto.id,
        almacenId: almacen.id,
        almacenDestinoId: null,
        cantidad: dto.cantidad,
        costoUnitario: null,
        cantidadAnterior: anterior,
        signo,
      });

      await this.inventario.modificarExistencia(
        manager.getRepository(ExistenciaEntity),
        existencia,
        signo * dto.cantidad,
      );

      const total = await this.inventario.totalDelProducto(manager, contexto.negocioId, producto.id);
      await this.notificaciones.evaluar(manager, contexto.negocioId, producto, total);

      await this.auditoria.registrar(
        {
          negocioId: contexto.negocioId,
          usuarioId: contexto.usuarioId,
          usuarioEmail: contexto.correo,
          accion: 'CREAR',
          entidad: 'MOVIMIENTO',
          entidadId: movimiento.id,
          descripcion:
            'Ajuste ' + (signo > 0 ? 'de aumento' : 'de disminucion') +
            ' de ' + dto.cantidad + ' unidad(es) de ' + producto.nombre + ' (' + motivo.nombre + ')',
          datosDespues: { numero, tipo: 'AJUSTE', cantidad: dto.cantidad, existencias: total },
          ip: contexto.ip,
          userAgent: contexto.userAgent,
        },
        manager,
      );

      return this.presentarMovimiento(movimiento, {
        producto: producto.nombre,
        almacen: almacen.nombre,
        proveedor: null,
        cantidad: dto.cantidad,
        costoUnitario: null,
        existencias: total,
        cantidadAnterior: anterior,
      });
    });
  }

  // -----------------------------------------------------------------
  // RN-06 · anular un movimiento (con movimiento contrario)
  // -----------------------------------------------------------------
  async anular(
    id: number,
    dto: AnularMovimientoDto,
    contexto: RequestContext,
  ): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(MovimientoEntity);
      const original = await repo.findOne({ where: { id, negocioId: contexto.negocioId } });

      if (!original) {
        throw new AppError(CodigoError.NO_ENCONTRADO, 'El movimiento no existe.', 404);
      }

      if (original.estado === 'ANULADO') {
        throw new AppError(
          CodigoError.MOVIMIENTO_ANULADO,
          'El movimiento ' + original.numero + ' ya fue anulado.',
          409,
        );
      }

      const detalles = await manager.getRepository(MovimientoDetalleEntity).find({
        where: { movimientoId: original.id },
      });

      // el movimiento contrario NO consume consecutivo: comparte numero con un
      // sufijo, para que la numeracion MOV-XXXX no tenga huecos (decision 13)
      const numeroInverso = original.numero + '-AN';

      const tipoInverso =
        original.tipo === 'ENTRADA' ? 'SALIDA' : original.tipo === 'SALIDA' ? 'ENTRADA' : 'AJUSTE';

      const inverso = await repo.save({
        negocioId: contexto.negocioId,
        numero: numeroInverso,
        tipo: tipoInverso,
        estado: 'COMPLETADO',
        fecha: normalizarFecha(hoyEnColombia()),
        proveedorId: original.proveedorId,
        usuarioId: contexto.usuarioId,
        observaciones:
          'Anulacion del movimiento ' + original.numero + (dto.observaciones ? ': ' + dto.observaciones : ''),
        costoTotal: 0,
        movimientoAnuladoId: original.id,
      });

      for (const detalle of detalles) {
        let delta = 0;
        let signo = 1;

        if (original.tipo === 'ENTRADA') {
          delta = -detalle.cantidad;
        } else if (original.tipo === 'SALIDA') {
          delta = detalle.cantidad;
        } else {
          delta = -detalle.signo * detalle.cantidad;
          signo = -detalle.signo;
        }

        const existencia = await this.inventario.bloquearExistencia(
          manager,
          contexto.negocioId,
          detalle.productoId,
          detalle.almacenId,
        );
        const anterior = existencia.cantidadActual;

        if (anterior + delta < 0) {
          throw new AppError(
            CodigoError.CONFLICTO,
            'No se puede anular: dejaria las existencias en negativo.',
            409,
          );
        }

        await this.inventario.modificarExistencia(
          manager.getRepository(ExistenciaEntity),
          existencia,
          delta,
        );

        await manager.getRepository(MovimientoDetalleEntity).save({
          movimientoId: inverso.id,
          negocioId: contexto.negocioId,
          productoId: detalle.productoId,
          almacenId: detalle.almacenId,
          almacenDestinoId: null,
          cantidad: detalle.cantidad,
          costoUnitario: detalle.costoUnitario,
          cantidadAnterior: anterior,
          signo,
        });
      }

      original.estado = 'ANULADO';
      original.anuladoEn = new Date();
      original.movimientoAnuladoId = inverso.id;
      await repo.save(original);

      await this.auditoria.registrar(
        {
          negocioId: contexto.negocioId,
          usuarioId: contexto.usuarioId,
          usuarioEmail: contexto.correo,
          accion: 'ANULAR',
          entidad: 'MOVIMIENTO',
          entidadId: original.id,
          descripcion: 'Anulacion del movimiento ' + original.numero,
          datosAntes: { numero: original.numero, estado: 'COMPLETADO' },
          datosDespues: { numero: original.numero, estado: 'ANULADO', contrario: numeroInverso },
          ip: contexto.ip,
          userAgent: contexto.userAgent,
        },
        manager,
      );

      return {
        movimiento: this.presentarMovimiento(original, await this.datosDetalle(original.id)),
        movimientoContrario: { id: inverso.id, numero: numeroInverso, tipo: tipoInverso },
      };
    });
  }

  /** Motivos de salida y de ajuste, para el formulario de movimiento. */
  async motivos(tipo?: 'SALIDA' | 'AJUSTE'): Promise<{ motivos: Record<string, unknown>[] }> {
    const qb = this.dataSource
      .getRepository(MotivoMovimientoEntity)
      .createQueryBuilder('m')
      .where('m.estado = :estado', { estado: 'ACTIVO' });
    if (tipo) {
      qb.andWhere('m.tipo = :tipo', { tipo });
    }
    const motivos = await qb.orderBy('m.nombre', 'ASC').getMany();
    return {
      motivos: motivos.map((motivo) => ({
        id: motivo.id,
        tipo: motivo.tipo,
        nombre: motivo.nombre,
        requiereObservacion: motivo.requiereObservacion === 1,
      })),
    };
  }

  // -----------------------------------------------------------------
  // RF-36, RF-37 · historial y detalle
  // -----------------------------------------------------------------
  async listar(
    filtros: { tipo?: string; fechaDesde?: string; fechaHasta?: string; almacenId?: number },
    paginacion: { limite: number; size: number; orden?: 'asc' | 'desc' },
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; movimientos: Record<string, unknown>[] }> {
    const qb = this.dataSource
      .getRepository(MovimientoEntity)
      .createQueryBuilder('m')
      .where('m.negocio_id = :negocioId', { negocioId });

    if (filtros.tipo) {
      qb.andWhere('m.tipo = :tipo', { tipo: filtros.tipo });
    }
    if (filtros.fechaDesde) {
      qb.andWhere('m.fecha >= :fechaDesde', { fechaDesde: normalizarFecha(filtros.fechaDesde) });
    }
    if (filtros.fechaHasta) {
      qb.andWhere('m.fecha <= :fechaHasta', { fechaHasta: normalizarFecha(filtros.fechaHasta) });
    }
    if (filtros.almacenId) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM movimiento_detalle d WHERE d.movimiento_id = m.id AND d.almacen_id = :almacenId)',
        { almacenId: filtros.almacenId },
      );
    }

    const total = await qb.getCount();

    const orden = paginacion.orden === 'asc' ? 'ASC' : 'DESC';
    const filas = await qb
      .orderBy('m.fecha', orden)
      .addOrderBy('m.id', orden)
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    const movimientos: Record<string, unknown>[] = [];
    for (const fila of filas) {
      movimientos.push(this.presentarMovimiento(fila, await this.datosDetalle(fila.id)));
    }

    return {
      total,
      pagina: Math.floor(paginacion.limite / paginacion.size) + 1,
      size: paginacion.size,
      movimientos,
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const movimiento = await this.dataSource
      .getRepository(MovimientoEntity)
      .findOne({ where: { id, negocioId } });

    if (!movimiento) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El movimiento no existe.', 404);
    }

    return this.presentarMovimiento(movimiento, await this.datosDetalle(id));
  }

  // -----------------------------------------------------------------
  // Ayudantes privados
  // -----------------------------------------------------------------
  private async buscarProductoActivo(
    manager: EntityManager,
    id: number,
    negocioId: number,
  ): Promise<ProductoEntity> {
    const producto = await manager
      .getRepository(ProductoEntity)
      .findOne({ where: { id, negocioId, estado: 'ACTIVO' } });

    if (!producto) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El producto no existe o esta inactivo.',
        422,
        [{ campo: 'productoId', detalle: 'Producto no disponible' }],
      );
    }
    return producto;
  }

  private async buscarAlmacenActivo(
    manager: EntityManager,
    id: number,
    negocioId: number,
  ): Promise<AlmacenEntity> {
    const almacen = await manager
      .getRepository(AlmacenEntity)
      .findOne({ where: { id, negocioId, estado: 'ACTIVO' } });

    if (!almacen) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El almacen no existe o esta inactivo.',
        422,
        [{ campo: 'almacenId', detalle: 'Almacen no disponible' }],
      );
    }
    return almacen;
  }

  private async buscarProveedorActivo(
    manager: EntityManager,
    id: number,
    negocioId: number,
  ): Promise<ProveedorEntity> {
    const proveedor = await manager
      .getRepository(ProveedorEntity)
      .findOne({ where: { id, negocioId, estado: 'ACTIVO' } });

    if (!proveedor) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El proveedor no existe o esta inactivo.',
        422,
        [{ campo: 'proveedorId', detalle: 'Proveedor no disponible' }],
      );
    }
    return proveedor;
  }

  private async buscarMotivo(
    manager: EntityManager,
    id: number,
    tipo: 'SALIDA' | 'AJUSTE',
  ): Promise<MotivoMovimientoEntity> {
    const motivo = await manager
      .getRepository(MotivoMovimientoEntity)
      .findOne({ where: { id, tipo, estado: 'ACTIVO' } });

    if (!motivo) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El motivo no existe o no corresponde a un movimiento de tipo ' + tipo + '.',
        422,
        [{ campo: 'motivoId', detalle: 'Motivo no valido' }],
      );
    }
    return motivo;
  }

  /** Numero consecutivo del negocio, generado dentro de la transaccion (RF-35). */
  private async siguienteNumero(manager: EntityManager, negocioId: number): Promise<string> {
    await manager.query(
      'UPDATE negocio SET consecutivo_movimiento = LAST_INSERT_ID(consecutivo_movimiento + 1) WHERE id = ?',
      [negocioId],
    );

    const filas = await manager.query('SELECT LAST_INSERT_ID() AS valor');
    const valor = Array.isArray(filas) ? filas[0].valor : filas?.valor;
    const numero = Number(valor);

    if (!Number.isFinite(numero) || numero < 1) {
      throw new Error('No se pudo generar el consecutivo de movimiento');
    }

    return 'MOV-' + String(numero).padStart(4, '0');
  }

  /** RN-13: la fecha de un movimiento no puede ser futura. */
  private verificarFechaNoFutura(fecha: string): void {
    if (fecha > hoyEnColombia()) {
      throw new AppError(
        CodigoError.FECHA_FUTURA,
        'La fecha del movimiento no puede ser futura.',
        400,
        [{ campo: 'fecha', detalle: 'La fecha no puede ser futura' }],
      );
    }
  }

  /** Datos de las lineas del movimiento, para el historial y el detalle. */
  private async datosDetalle(movimientoId: number): Promise<Record<string, unknown>> {
    const detalleRepo = this.dataSource.getRepository(MovimientoDetalleEntity);
    const lineas = await detalleRepo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.producto', 'producto')
      .leftJoinAndSelect('d.almacen', 'almacen')
      .where('d.movimiento_id = :movimientoId', { movimientoId })
      .getMany();

    if (lineas.length === 0) {
      return { lineas: [] };
    }

    const primera = lineas[0];
    return {
      lineas: lineas.map((linea) => ({
        producto: linea.producto?.nombre ?? null,
        almacen: linea.almacen?.nombre ?? null,
        cantidad: linea.cantidad,
        costoUnitario: linea.costoUnitario,
        cantidadAnterior: linea.cantidadAnterior,
        signo: linea.signo,
      })),
      producto: primera.producto?.nombre ?? null,
      almacen: primera.almacen?.nombre ?? null,
      cantidad: primera.cantidad,
      costoUnitario: primera.costoUnitario,
      cantidadAnterior: primera.cantidadAnterior,
    };
  }

  private presentarMovimiento(
    movimiento: MovimientoEntity,
    datos: Record<string, unknown>,
  ): Record<string, unknown> {
    return {
      id: movimiento.id,
      numero: movimiento.numero,
      tipo: movimiento.tipo,
      estado: movimiento.estado,
      fecha: movimiento.fecha,
      proveedorId: movimiento.proveedorId,
      usuarioId: movimiento.usuarioId,
      observaciones: movimiento.observaciones,
      costoTotal: Number(movimiento.costoTotal ?? 0),
      movimientoAnuladoId: movimiento.movimientoAnuladoId,
      anuladoEn: movimiento.anuladoEn,
      creadoEn: movimiento.creadoEn,
      ...datos,
    };
  }
}

