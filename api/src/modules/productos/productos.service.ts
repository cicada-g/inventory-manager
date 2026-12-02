import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlmacenEntity } from '../../database/entities/almacen.entity';
import { CategoriaEntity } from '../../database/entities/categoria.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ProveedorEntity } from '../../database/entities/proveedor.entity';
import { UnidadMedidaEntity } from '../../database/entities/unidad_medida.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { calcularEstadoProducto } from '../../common/domain/estado-producto';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { ActualizarProductoDto, CrearProductoDto } from './dto/productos.dto';

/**
 * Catalogo de productos (RF-12 a RF-17).
 *
 * El estado del producto NO se guarda: se calcula con las existencias reales
 * (AD-09). El precio de venta no puede ser menor que el de compra y el stock
 * maximo no puede ser menor que el minimo (RD-05).
 */
@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(ProductoEntity)
    private readonly repo: Repository<ProductoEntity>,
    @InjectRepository(CategoriaEntity)
    private readonly categoriaRepo: Repository<CategoriaEntity>,
    @InjectRepository(ProveedorEntity)
    private readonly proveedorRepo: Repository<ProveedorEntity>,
    @InjectRepository(UnidadMedidaEntity)
    private readonly unidadRepo: Repository<UnidadMedidaEntity>,
    @InjectRepository(ExistenciaEntity)
    private readonly existenciaRepo: Repository<ExistenciaEntity>,
    @InjectRepository(MovimientoDetalleEntity)
    private readonly detalleRepo: Repository<MovimientoDetalleEntity>,
  ) {}

  async listar(
    filtros: { busqueda?: string; categoriaId?: number; estado?: string; proveedorId?: number },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; productos: Record<string, unknown>[] }> {
    const totalExistencias =
      '(SELECT COALESCE(SUM(e.cantidad_actual), 0) FROM existencia e ' +
      'WHERE e.producto_id = p.id AND e.negocio_id = p.negocio_id)';

    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.categoria', 'categoria')
      .leftJoinAndSelect('p.proveedor', 'proveedor')
      .leftJoinAndSelect('p.unidadMedida', 'unidad')
      .addSelect(totalExistencias, 'totalExistencias')
      .where('p.negocio_id = :negocioId', { negocioId });

    if (filtros.busqueda) {
      qb.andWhere('(p.nombre LIKE :busqueda OR p.sku LIKE :busqueda)', {
        busqueda: '%' + filtros.busqueda + '%',
      });
    }
    if (filtros.categoriaId) {
      qb.andWhere('p.categoria_id = :categoriaId', { categoriaId: filtros.categoriaId });
    }
    if (filtros.proveedorId) {
      qb.andWhere('p.proveedor_id = :proveedorId', { proveedorId: filtros.proveedorId });
    }
    if (filtros.estado) {
      qb.andWhere('p.estado = :estado', { estado: filtros.estado });
    }

    const total = await qb.getCount();

    const orden = paginacion.orden === 'asc' ? 'ASC' : 'DESC';
    const columnaOrden = this.columnaOrden(paginacion.sort);

    const { entities, raw } = await qb
      .orderBy(columnaOrden === 'existencias' ? totalExistencias : columnaOrden, orden)
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getRawAndEntities();

    const totales = new Map<number, number>();
    for (const fila of raw) {
      totales.set(Number(fila.p_id ?? fila.id), Number(fila.totalExistencias ?? 0));
    }

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      productos: entities.map((producto) => {
        const existenciaTotal = totales.get(producto.id) ?? 0;
        return this.presentar(producto, existenciaTotal);
      }),
    };
  }

  /** Catalogo de unidades de medida, para el formulario de producto. */
  async unidades(): Promise<{ unidades: Record<string, unknown>[] }> {
    const unidades = await this.unidadRepo
      .createQueryBuilder('u')
      .where('u.estado = :estado', { estado: 'ACTIVO' })
      .orderBy('u.nombre', 'ASC')
      .getMany();

    return {
      unidades: unidades.map((unidad) => ({
        id: unidad.id,
        nombre: unidad.nombre,
        abreviatura: unidad.abreviatura,
      })),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const producto = await this.repo.findOne({
      where: { id, negocioId },
      relations: ['categoria', 'proveedor', 'unidadMedida'],
    });

    if (!producto) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El producto no existe.', 404);
    }

    const existencias = await this.existenciaRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.almacen', 'almacen')
      .where('e.producto_id = :id', { id })
      .andWhere('e.negocio_id = :negocioId', { negocioId })
      .getMany();

    const total = existencias.reduce((suma, e) => suma + e.cantidadActual, 0);

    const movimientos = await this.detalleRepo
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.movimiento', 'movimiento')
      .where('d.producto_id = :id', { id })
      .andWhere('d.negocio_id = :negocioId', { negocioId })
      .orderBy('movimiento.fecha', 'DESC')
      .limit(20)
      .getMany();

    return {
      ...this.presentar(producto, total),
      // el total se llama 'existencias' y el desglose 'existenciasPorAlmacen':
      // un mismo nombre para un numero y para una lista confunde a la interfaz
      existenciasPorAlmacen: existencias.map((e) => ({
        almacen: e.almacen?.nombre ?? null,
        almacenId: e.almacenId,
        cantidad: e.cantidadActual,
        estado: calcularEstadoProducto(e.cantidadActual, producto.stockMinimo),
      })),
      movimientos: movimientos.map((m) => ({
        numero: m.movimiento?.numero ?? null,
        tipo: m.movimiento?.tipo ?? null,
        fecha: m.movimiento?.fecha ?? null,
        cantidad: m.cantidad,
      })),
    };
  }

  async crear(dto: CrearProductoDto, negocioId: number): Promise<Record<string, unknown>> {
    await this.verificarSkuUnico(dto.sku, negocioId, null);
    await this.verificarRelaciones(dto, negocioId);
    this.verificarPrecios(dto.precioCompra, dto.precioVenta, dto.stockMinimo, dto.stockMaximo);

    const producto = await this.repo.save(
      this.repo.create({
        negocioId,
        nombre: dto.nombre.trim(),
        sku: dto.sku.trim(),
        codigoBarras: dto.codigoBarras ?? null,
        descripcion: dto.descripcion ?? null,
        categoriaId: dto.categoriaId,
        proveedorId: dto.proveedorId,
        unidadMedidaId: dto.unidadMedidaId,
        precioCompra: dto.precioCompra,
        precioVenta: dto.precioVenta,
        stockMinimo: dto.stockMinimo,
        stockMaximo: dto.stockMaximo,
        imagen: dto.imagen ?? null,
        estado: 'ACTIVO',
      }),
    );

    // RN-12: un producto nuevo arranca con existencias en 0
    return this.detalle(producto.id, negocioId);
  }

  async actualizar(
    id: number,
    dto: ActualizarProductoDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const producto = await this.repo.findOne({ where: { id, negocioId } });
    if (!producto) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El producto no existe.', 404);
    }

    if (dto.sku !== undefined && dto.sku.trim() !== producto.sku) {
      await this.verificarSkuUnico(dto.sku, negocioId, id);
      producto.sku = dto.sku.trim();
    }
    if (dto.nombre !== undefined) {
      producto.nombre = dto.nombre.trim();
    }
    if (dto.codigoBarras !== undefined) {
      producto.codigoBarras = dto.codigoBarras;
    }
    if (dto.descripcion !== undefined) {
      producto.descripcion = dto.descripcion;
    }
    if (dto.categoriaId !== undefined) {
      await this.verificarCategoria(dto.categoriaId, negocioId);
      producto.categoriaId = dto.categoriaId;
    }
    if (dto.proveedorId !== undefined) {
      await this.verificarProveedor(dto.proveedorId, negocioId);
      producto.proveedorId = dto.proveedorId;
    }
    if (dto.unidadMedidaId !== undefined && dto.unidadMedidaId !== producto.unidadMedidaId) {
      await this.verificarUnidad(dto.unidadMedidaId);
      // RN-12: la unidad no cambia si el producto ya tiene movimientos
      const movimientos = await this.detalleRepo.count({ where: { productoId: id, negocioId } });
      if (movimientos > 0) {
        throw new AppError(
          CodigoError.REGLA_NEGOCIO,
          'La unidad de medida no se puede cambiar porque el producto ya tiene movimientos.',
          422,
          [{ campo: 'unidadMedidaId', detalle: 'El producto ya tiene movimientos registrados' }],
        );
      }
      producto.unidadMedidaId = dto.unidadMedidaId;
    }

    const precioCompra = dto.precioCompra ?? producto.precioCompra;
    const precioVenta = dto.precioVenta ?? producto.precioVenta;
    const stockMinimo = dto.stockMinimo ?? producto.stockMinimo;
    const stockMaximo = dto.stockMaximo ?? producto.stockMaximo;
    this.verificarPrecios(precioCompra, precioVenta, stockMinimo, stockMaximo);

    producto.precioCompra = precioCompra;
    producto.precioVenta = precioVenta;
    producto.stockMinimo = stockMinimo;
    producto.stockMaximo = stockMaximo;
    if (dto.imagen !== undefined) {
      producto.imagen = dto.imagen;
    }

    await this.repo.save(producto);
    return this.detalle(id, negocioId);
  }

  /** RN-05 / RF-16: se desactiva o se reactiva, nunca se borra. */
  async cambiarEstado(id: number, estado: 'ACTIVO' | 'INACTIVO', negocioId: number): Promise<Record<string, unknown>> {
    const producto = await this.repo.findOne({ where: { id, negocioId } });
    if (!producto) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El producto no existe.', 404);
    }
    producto.estado = estado;
    await this.repo.save(producto);
    return this.detalle(id, negocioId);
  }

  private presentar(producto: ProductoEntity, total: number): Record<string, unknown> {
    return {
      id: producto.id,
      nombre: producto.nombre,
      sku: producto.sku,
      codigoBarras: producto.codigoBarras,
      descripcion: producto.descripcion,
      categoriaId: producto.categoriaId,
      categoria: producto.categoria?.nombre ?? null,
      proveedorId: producto.proveedorId,
      proveedor: producto.proveedor?.razonSocial ?? null,
      unidadMedidaId: producto.unidadMedidaId,
      unidadMedida: producto.unidadMedida?.nombre ?? null,
      precioCompra: Number(producto.precioCompra ?? 0),
      precioVenta: Number(producto.precioVenta ?? 0),
      stockMinimo: producto.stockMinimo,
      stockMaximo: producto.stockMaximo,
      existencias: total,
      estadoStock: calcularEstadoProducto(total, producto.stockMinimo),
      imagen: producto.imagen,
      estado: producto.estado,
    };
  }

  private columnaOrden(sort: string | undefined): string {
    if (sort === 'precio' || sort === 'precio_venta') {
      return 'p.precio_venta';
    }
    if (sort === 'precio_compra') {
      return 'p.precio_compra';
    }
    if (sort === 'existencias') {
      return 'existencias';
    }
    return 'p.nombre';
  }

  private async verificarSkuUnico(sku: string, negocioId: number, exceptoId: number | null): Promise<void> {
    const qb = this.repo
      .createQueryBuilder('p')
      .where('p.negocio_id = :negocioId', { negocioId })
      .andWhere('p.sku = :sku', { sku: sku.trim() });
    if (exceptoId) {
      qb.andWhere('p.id <> :exceptoId', { exceptoId });
    }
    if (await qb.getExists()) {
      throw new AppError(
        CodigoError.SKU_DUPLICADO,
        'Ya existe un producto con ese SKU en este negocio.',
        409,
        [{ campo: 'sku', detalle: 'SKU repetido en este negocio' }],
      );
    }
  }

  /** RD-05: precio de venta >= precio de compra y stock maximo >= stock minimo. */
  private verificarPrecios(
    precioCompra: number,
    precioVenta: number,
    stockMinimo: number,
    stockMaximo: number,
  ): void {
    if (precioVenta < precioCompra) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El precio de venta no puede ser menor que el de compra.',
        422,
        [{ campo: 'precioVenta', detalle: 'Debe ser mayor o igual al precio de compra' }],
      );
    }
    if (stockMaximo < stockMinimo) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El stock maximo no puede ser menor que el minimo.',
        422,
        [{ campo: 'stockMaximo', detalle: 'Debe ser mayor o igual al stock minimo' }],
      );
    }
  }

  private async verificarRelaciones(dto: CrearProductoDto, negocioId: number): Promise<void> {
    await this.verificarCategoria(dto.categoriaId, negocioId);
    await this.verificarProveedor(dto.proveedorId, negocioId);
    await this.verificarUnidad(dto.unidadMedidaId);
  }

  private async verificarCategoria(id: number, negocioId: number): Promise<void> {
    const categoria = await this.categoriaRepo.findOne({ where: { id, negocioId, estado: 'ACTIVO' } });
    if (!categoria) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'La categoria no existe o esta inactiva.',
        422,
        [{ campo: 'categoriaId', detalle: 'Categoria no disponible' }],
      );
    }
  }

  private async verificarProveedor(id: number, negocioId: number): Promise<void> {
    const proveedor = await this.proveedorRepo.findOne({ where: { id, negocioId, estado: 'ACTIVO' } });
    if (!proveedor) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El proveedor no existe o esta inactivo.',
        422,
        [{ campo: 'proveedorId', detalle: 'Proveedor no disponible' }],
      );
    }
  }

  private async verificarUnidad(id: number): Promise<void> {
    const unidad = await this.unidadRepo.findOne({ where: { id, estado: 'ACTIVO' } });
    if (!unidad) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'La unidad de medida no existe o esta inactiva.',
        422,
        [{ campo: 'unidadMedidaId', detalle: 'Unidad no disponible' }],
      );
    }
  }
}
