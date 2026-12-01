import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { calcularEstadoProducto } from '../../common/domain/estado-producto';
import { PaginacionDto } from '../../common/dto/paginacion.dto';

/**
 * Existencias por producto y almacen (RF-30, RF-31).
 *
 * En la pantalla de inventario el estado se calcula POR ALMACEN con el mismo
 * stock minimo del producto (decision 8 del acta); en el listado de productos
 * se calcula con el total de todos los almacenes (AD-09).
 */
@Injectable()
export class ExistenciasService {
  constructor(
    @InjectRepository(ExistenciaEntity)
    private readonly repo: Repository<ExistenciaEntity>,
    @InjectRepository(ProductoEntity)
    private readonly productoRepo: Repository<ProductoEntity>,
  ) {}

  async listar(
    filtros: { categoriaId?: number; almacenId?: number; estado?: string },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; existencias: Record<string, unknown>[] }> {
    const qb = this.repo
      .createQueryBuilder('e')
      .innerJoin('e.producto', 'p')
      .innerJoin('e.almacen', 'a')
      .select(['e', 'p', 'a'])
      .where('e.negocio_id = :negocioId', { negocioId });

    if (filtros.categoriaId) {
      qb.andWhere('p.categoria_id = :categoriaId', { categoriaId: filtros.categoriaId });
    }
    if (filtros.almacenId) {
      qb.andWhere('e.almacen_id = :almacenId', { almacenId: filtros.almacenId });
    }

    const total = await qb.getCount();
    const filas = await qb
      .orderBy('p.nombre', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    let existencias = filas.map((existencia) => this.presentar(existencia));

    if (filtros.estado) {
      existencias = existencias.filter((e) => e.estadoStock === filtros.estado);
    }

    return { total, pagina: paginacion.page, size: paginacion.size, existencias };
  }

  /** RF-31: disponibilidad de un producto en cada almacen. */
  async disponibilidadProducto(productoId: number, negocioId: number): Promise<Record<string, unknown>> {
    const producto = await this.productoRepo.findOne({ where: { id: productoId, negocioId } });
    if (!producto) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El producto no existe.', 404);
    }

    const existencias = await this.repo
      .createQueryBuilder('e')
      .innerJoin('e.almacen', 'a')
      .where('e.producto_id = :productoId', { productoId })
      .andWhere('e.negocio_id = :negocioId', { negocioId })
      .orderBy('a.nombre', 'ASC')
      .getMany();

    const total = existencias.reduce((suma, e) => suma + e.cantidadActual, 0);

    return {
      productoId: producto.id,
      nombre: producto.nombre,
      sku: producto.sku,
      stockMinimo: producto.stockMinimo,
      stockMaximo: producto.stockMaximo,
      existencias: existencias.map((e) => this.presentar(e)),
      total,
      estadoStock: calcularEstadoProducto(total, producto.stockMinimo),
    };
  }

  private presentar(existencia: ExistenciaEntity): Record<string, unknown> {
    const producto = existencia.producto;
    const almacen = existencia.almacen;
    const stockMinimo = producto?.stockMinimo ?? 0;

    return {
      productoId: existencia.productoId,
      producto: producto?.nombre ?? null,
      sku: producto?.sku ?? null,
      almacenId: existencia.almacenId,
      almacen: almacen?.nombre ?? null,
      cantidad: existencia.cantidadActual,
      stockMinimo,
      stockMaximo: producto?.stockMaximo ?? 0,
      estadoStock: calcularEstadoProducto(existencia.cantidadActual, stockMinimo),
    };
  }
}
