import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlmacenEntity } from '../../database/entities/almacen.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { ActualizarAlmacenDto, CrearAlmacenDto } from './dto/almacenes.dto';

/**
 * Almacenes y puntos de venta (RF-26 a RF-29).
 *
 * El codigo es unico por negocio (RD-09) y un almacen con existencias
 * mayores a cero no se puede desactivar (RN-08).
 */
@Injectable()
export class AlmacenesService {
  constructor(
    @InjectRepository(AlmacenEntity)
    private readonly repo: Repository<AlmacenEntity>,
    @InjectRepository(ExistenciaEntity)
    private readonly existenciaRepo: Repository<ExistenciaEntity>,
    @InjectRepository(MovimientoDetalleEntity)
    private readonly detalleRepo: Repository<MovimientoDetalleEntity>,
    @InjectRepository(UsuarioNegocioEntity)
    private readonly vinculoRepo: Repository<UsuarioNegocioEntity>,
  ) {}

  async listar(
    filtros: { busqueda?: string; estado?: string },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; almacenes: Record<string, unknown>[] }> {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoin('a.responsable', 'responsable')
      .where('a.negocio_id = :negocioId', { negocioId });

    if (filtros.busqueda) {
      qb.andWhere('a.nombre LIKE :busqueda', { busqueda: '%' + filtros.busqueda + '%' });
    }
    if (filtros.estado) {
      qb.andWhere('a.estado = :estado', { estado: filtros.estado });
    }

    const total = await qb.getCount();
    const almacenes = await qb
      .orderBy('a.nombre', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    const conteos = await this.conteoProductos(negocioId);

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      almacenes: almacenes.map((almacen) => ({
        id: almacen.id,
        nombre: almacen.nombre,
        codigo: almacen.codigo,
        descripcion: almacen.descripcion,
        direccion: almacen.direccion,
        responsable: almacen.responsable
          ? almacen.responsable.nombre + ' ' + almacen.responsable.apellidos
          : null,
        productos: conteos.get(almacen.id) ?? 0,
        estado: almacen.estado,
      })),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const almacen = await this.repo.findOne({ where: { id, negocioId }, relations: ['responsable'] });
    if (!almacen) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El almacen no existe.', 404);
    }

    const existencias = await this.existenciaRepo
      .createQueryBuilder('e')
      .leftJoin('e.producto', 'producto')
      .where('e.almacen_id = :id', { id })
      .andWhere('e.negocio_id = :negocioId', { negocioId })
      .andWhere('e.cantidad_actual > 0')
      .getMany();

    const movimientos = await this.detalleRepo.count({ where: { almacenId: id, negocioId } });

    return {
      id: almacen.id,
      nombre: almacen.nombre,
      codigo: almacen.codigo,
      descripcion: almacen.descripcion,
      direccion: almacen.direccion,
      responsable: almacen.responsable
        ? { id: almacen.responsable.id, nombre: almacen.responsable.nombre + ' ' + almacen.responsable.apellidos }
        : null,
      productos: existencias.map((e) => ({
        id: e.productoId,
        nombre: e.producto?.nombre ?? null,
        cantidad: e.cantidadActual,
      })),
      movimientos,
      estado: almacen.estado,
      creadoEn: almacen.creadoEn,
    };
  }

  async crear(dto: CrearAlmacenDto, negocioId: number): Promise<Record<string, unknown>> {
    await this.verificarCodigoUnico(dto.codigo, negocioId, null);
    if (dto.responsableId) {
      await this.verificarResponsable(dto.responsableId, negocioId);
    }

    const almacen = await this.repo.save(
      this.repo.create({
        negocioId,
        nombre: dto.nombre.trim(),
        codigo: dto.codigo.trim().toUpperCase(),
        descripcion: dto.descripcion ?? null,
        direccion: dto.direccion ?? null,
        responsableId: dto.responsableId ?? null,
        estado: 'ACTIVO',
      }),
    );
    return this.detalle(almacen.id, negocioId);
  }

  async actualizar(
    id: number,
    dto: ActualizarAlmacenDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const almacen = await this.repo.findOne({ where: { id, negocioId } });
    if (!almacen) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El almacen no existe.', 404);
    }

    if (dto.nombre !== undefined) {
      almacen.nombre = dto.nombre.trim();
    }
    if (dto.descripcion !== undefined) {
      almacen.descripcion = dto.descripcion;
    }
    if (dto.direccion !== undefined) {
      almacen.direccion = dto.direccion;
    }
    if (dto.responsableId !== undefined) {
      if (dto.responsableId) {
        await this.verificarResponsable(dto.responsableId, negocioId);
      }
      almacen.responsableId = dto.responsableId;
    }

    await this.repo.save(almacen);
    return this.detalle(id, negocioId);
  }

  /** RN-08: un almacen con existencias mayores a 0 no se puede desactivar. */
  async cambiarEstado(id: number, estado: 'ACTIVO' | 'INACTIVO', negocioId: number): Promise<Record<string, unknown>> {
    const almacen = await this.repo.findOne({ where: { id, negocioId } });
    if (!almacen) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El almacen no existe.', 404);
    }

    if (estado === 'INACTIVO') {
      const existencias = await this.existenciaRepo
        .createQueryBuilder('e')
        .select('COALESCE(SUM(e.cantidad_actual), 0)', 'total')
        .where('e.almacen_id = :id', { id })
        .andWhere('e.negocio_id = :negocioId', { negocioId })
        .getRawOne<{ total: number }>();

      if (existencias && Number(existencias.total) > 0) {
        throw new AppError(
          CodigoError.ENTIDAD_EN_USO,
          'El almacen tiene existencias. Debe quedar en cero antes de desactivarlo.',
          409,
        );
      }
    }

    almacen.estado = estado;
    await this.repo.save(almacen);
    return this.detalle(id, negocioId);
  }

  private async verificarCodigoUnico(codigo: string, negocioId: number, exceptoId: number | null): Promise<void> {
    const qb = this.repo
      .createQueryBuilder('a')
      .where('a.negocio_id = :negocioId', { negocioId })
      .andWhere('a.codigo = :codigo', { codigo: codigo.trim().toUpperCase() });
    if (exceptoId) {
      qb.andWhere('a.id <> :exceptoId', { exceptoId });
    }
    if (await qb.getExists()) {
      throw new AppError(
        CodigoError.CONFLICTO,
        'Ya existe un almacen con ese codigo.',
        409,
        [{ campo: 'codigo', detalle: 'Codigo repetido en este negocio' }],
      );
    }
  }

  /** El responsable debe pertenecer al negocio: un usuario de otra empresa no puede ser responsable de este almacen. */
  private async verificarResponsable(usuarioId: number, negocioId: number): Promise<void> {
    const vinculo = await this.vinculoRepo.findOne({ where: { usuarioId, negocioId } });
    if (!vinculo) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El responsable no pertenece a este negocio.',
        422,
        [{ campo: 'responsableId', detalle: 'El usuario no esta vinculado a este negocio' }],
      );
    }
  }

  private async conteoProductos(negocioId: number): Promise<Map<number, number>> {
    const filas = await this.existenciaRepo
      .createQueryBuilder('e')
      .select('e.almacen_id', 'almacenId')
      .addSelect('COUNT(DISTINCT e.producto_id)', 'total')
      .where('e.negocio_id = :negocioId', { negocioId })
      .groupBy('e.almacen_id')
      .getRawMany<{ almacenId: number; total: number }>();

    const mapa = new Map<number, number>();
    for (const fila of filas) {
      mapa.set(Number(fila.almacenId), Number(fila.total));
    }
    return mapa;
  }
}
