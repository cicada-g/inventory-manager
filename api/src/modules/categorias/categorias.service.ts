import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriaEntity } from '../../database/entities/categoria.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { CrearCategoriaDto, ActualizarCategoriaDto } from './dto/categorias.dto';

/**
 * Categorias de productos con jerarquia opcional (RF-18 a RF-21).
 *
 * Reglas: el nombre es unico por negocio (RD-09) y una categoria con
 * productos activos no se puede desactivar (RN-08).
 */
@Injectable()
export class CategoriasService {
  constructor(
    @InjectRepository(CategoriaEntity)
    private readonly repo: Repository<CategoriaEntity>,
    @InjectRepository(ProductoEntity)
    private readonly productoRepo: Repository<ProductoEntity>,
  ) {}

  async listar(
    filtros: { busqueda?: string; estado?: string },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; categorias: Record<string, unknown>[] }> {
    const qb = this.repo
      .createQueryBuilder('c')
      .leftJoin('c.categoriaPadre', 'padre')
      .where('c.negocio_id = :negocioId', { negocioId });

    if (filtros.busqueda) {
      qb.andWhere('c.nombre LIKE :busqueda', { busqueda: '%' + filtros.busqueda + '%' });
    }
    if (filtros.estado) {
      qb.andWhere('c.estado = :estado', { estado: filtros.estado });
    }

    const total = await qb.getCount();
    const categorias = await qb
      .orderBy('c.nombre', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    const productosPorCategoria = await this.conteoProductos(negocioId);

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      categorias: categorias.map((categoria) => ({
        id: categoria.id,
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
        categoriaPadreId: categoria.categoriaPadreId,
        categoriaPadre: categoria.categoriaPadre?.nombre ?? null,
        productos: productosPorCategoria.get(categoria.id) ?? 0,
        estado: categoria.estado,
        creadoEn: categoria.creadoEn,
      })),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const categoria = await this.repo.findOne({ where: { id, negocioId } });
    if (!categoria) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'La categoria no existe.', 404);
    }
    const productos = await this.productoRepo.count({
      where: { categoriaId: id, negocioId, estado: 'ACTIVO' },
    });
    return {
      id: categoria.id,
      nombre: categoria.nombre,
      descripcion: categoria.descripcion,
      categoriaPadreId: categoria.categoriaPadreId,
      productos,
      estado: categoria.estado,
      creadoEn: categoria.creadoEn,
      actualizadoEn: categoria.actualizadoEn,
    };
  }

  async crear(dto: CrearCategoriaDto, negocioId: number): Promise<Record<string, unknown>> {
    const nombre = dto.nombre.trim();
    await this.verificarNombreUnico(nombre, negocioId, null);
    if (dto.categoriaPadreId) {
      await this.verificarPadre(dto.categoriaPadreId, negocioId);
    }

    const categoria = await this.repo.save(
      this.repo.create({
        negocioId,
        nombre,
        descripcion: dto.descripcion ?? null,
        categoriaPadreId: dto.categoriaPadreId ?? null,
        estado: 'ACTIVO',
      }),
    );

    return this.detalle(categoria.id, negocioId);
  }

  async actualizar(
    id: number,
    dto: ActualizarCategoriaDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const categoria = await this.repo.findOne({ where: { id, negocioId } });
    if (!categoria) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'La categoria no existe.', 404);
    }

    if (dto.nombre !== undefined) {
      const nombre = dto.nombre.trim();
      await this.verificarNombreUnico(nombre, negocioId, id);
      categoria.nombre = nombre;
    }
    if (dto.descripcion !== undefined) {
      categoria.descripcion = dto.descripcion;
    }
    if (dto.categoriaPadreId !== undefined) {
      if (dto.categoriaPadreId === id) {
        throw new AppError(
          CodigoError.REGLA_NEGOCIO,
          'Una categoria no puede ser su propia categoria padre.',
          422,
          [{ campo: 'categoriaPadreId', detalle: 'No puede ser la misma categoria' }],
        );
      }
      if (dto.categoriaPadreId) {
        await this.verificarPadre(dto.categoriaPadreId, negocioId);
      }
      categoria.categoriaPadreId = dto.categoriaPadreId;
    }

    await this.repo.save(categoria);
    return this.detalle(id, negocioId);
  }

  /** RN-08: una categoria con productos activos no se puede desactivar. */
  async cambiarEstado(id: number, estado: 'ACTIVO' | 'INACTIVO', negocioId: number): Promise<Record<string, unknown>> {
    const categoria = await this.repo.findOne({ where: { id, negocioId } });
    if (!categoria) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'La categoria no existe.', 404);
    }

    if (estado === 'INACTIVO') {
      const productos = await this.productoRepo.count({
        where: { categoriaId: id, negocioId, estado: 'ACTIVO' },
      });
      if (productos > 0) {
        throw new AppError(
          CodigoError.ENTIDAD_EN_USO,
          'La categoria tiene ' + productos + ' producto(s) activo(s). Reasignelos antes de desactivarla.',
          409,
        );
      }
    }

    categoria.estado = estado;
    await this.repo.save(categoria);
    return this.detalle(id, negocioId);
  }

  private async verificarNombreUnico(nombre: string, negocioId: number, exceptoId: number | null): Promise<void> {
    const qb = this.repo
      .createQueryBuilder('c')
      .where('c.negocio_id = :negocioId', { negocioId })
      .andWhere('c.nombre = :nombre', { nombre });
    if (exceptoId) {
      qb.andWhere('c.id <> :exceptoId', { exceptoId });
    }
    if (await qb.getExists()) {
      throw new AppError(
        CodigoError.CONFLICTO,
        'Ya existe una categoria con ese nombre.',
        409,
        [{ campo: 'nombre', detalle: 'Nombre repetido en este negocio' }],
      );
    }
  }

  private async verificarPadre(padreId: number, negocioId: number): Promise<void> {
    const padre = await this.repo.findOne({ where: { id: padreId, negocioId } });
    if (!padre) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'La categoria padre no existe en este negocio.',
        422,
        [{ campo: 'categoriaPadreId', detalle: 'Categoria padre no valida' }],
      );
    }
  }

  private async conteoProductos(negocioId: number): Promise<Map<number, number>> {
    const filas = await this.productoRepo
      .createQueryBuilder('p')
      .select('p.categoria_id', 'categoriaId')
      .addSelect('COUNT(p.id)', 'total')
      .where('p.negocio_id = :negocioId', { negocioId })
      .andWhere('p.estado = :estado', { estado: 'ACTIVO' })
      .groupBy('p.categoria_id')
      .getRawMany<{ categoriaId: number; total: number }>();

    const mapa = new Map<number, number>();
    for (const fila of filas) {
      mapa.set(Number(fila.categoriaId), Number(fila.total));
    }
    return mapa;
  }
}
