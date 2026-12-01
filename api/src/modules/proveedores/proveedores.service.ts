import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ProveedorEntity } from '../../database/entities/proveedor.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { ActualizarProveedorDto, CrearProveedorDto } from './dto/proveedores.dto';

/**
 * Proveedores del negocio (RF-22 a RF-25).
 *
 * La identificacion es unica por negocio (RD-09) y un proveedor con productos
 * activos no se puede desactivar (RN-08).
 */
@Injectable()
export class ProveedoresService {
  constructor(
    @InjectRepository(ProveedorEntity)
    private readonly repo: Repository<ProveedorEntity>,
    @InjectRepository(ProductoEntity)
    private readonly productoRepo: Repository<ProductoEntity>,
  ) {}

  async listar(
    filtros: { busqueda?: string; ciudad?: string; estado?: string },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; proveedores: Record<string, unknown>[] }> {
    const qb = this.repo
      .createQueryBuilder('p')
      .where('p.negocio_id = :negocioId', { negocioId });

    if (filtros.busqueda) {
      qb.andWhere('p.razon_social LIKE :busqueda', { busqueda: '%' + filtros.busqueda + '%' });
    }
    if (filtros.ciudad) {
      qb.andWhere('p.ciudad = :ciudad', { ciudad: filtros.ciudad });
    }
    if (filtros.estado) {
      qb.andWhere('p.estado = :estado', { estado: filtros.estado });
    }

    const total = await qb.getCount();
    const proveedores = await qb
      .orderBy('p.razon_social', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    const conteos = await this.conteoProductos(negocioId);

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      proveedores: proveedores.map((proveedor) => ({
        id: proveedor.id,
        tipoIdentificacion: proveedor.tipoIdentificacion,
        numeroIdentificacion: proveedor.numeroIdentificacion,
        razonSocial: proveedor.razonSocial,
        nombreContacto: proveedor.nombreContacto,
        telefono: proveedor.telefono,
        correo: proveedor.correo,
        direccion: proveedor.direccion,
        ciudad: proveedor.ciudad,
        productos: conteos.get(proveedor.id) ?? 0,
        estado: proveedor.estado,
      })),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const proveedor = await this.repo.findOne({ where: { id, negocioId } });
    if (!proveedor) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El proveedor no existe.', 404);
    }

    const productos = await this.productoRepo
      .createQueryBuilder('p')
      .where('p.proveedor_id = :id', { id })
      .andWhere('p.negocio_id = :negocioId', { negocioId })
      .andWhere('p.estado = :estado', { estado: 'ACTIVO' })
      .getMany();

    return {
      id: proveedor.id,
      tipoIdentificacion: proveedor.tipoIdentificacion,
      numeroIdentificacion: proveedor.numeroIdentificacion,
      razonSocial: proveedor.razonSocial,
      nombreContacto: proveedor.nombreContacto,
      telefono: proveedor.telefono,
      correo: proveedor.correo,
      direccion: proveedor.direccion,
      ciudad: proveedor.ciudad,
      descripcion: proveedor.descripcion,
      productos: productos.map((p) => ({ id: p.id, nombre: p.nombre, sku: p.sku })),
      estado: proveedor.estado,
      creadoEn: proveedor.creadoEn,
    };
  }

  async crear(dto: CrearProveedorDto, negocioId: number): Promise<Record<string, unknown>> {
    await this.verificarIdentificacionUnica(dto.tipoIdentificacion, dto.numeroIdentificacion, negocioId, null);
    const proveedor = await this.repo.save(
      this.repo.create({
        negocioId,
        tipoIdentificacion: dto.tipoIdentificacion,
        numeroIdentificacion: dto.numeroIdentificacion.trim(),
        razonSocial: dto.razonSocial.trim(),
        nombreContacto: dto.nombreContacto ?? null,
        telefono: dto.telefono ?? null,
        correo: dto.correo ?? null,
        direccion: dto.direccion ?? null,
        ciudad: dto.ciudad ?? null,
        descripcion: dto.descripcion ?? null,
        estado: 'ACTIVO',
      }),
    );
    return this.detalle(proveedor.id, negocioId);
  }

  async actualizar(
    id: number,
    dto: ActualizarProveedorDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const proveedor = await this.repo.findOne({ where: { id, negocioId } });
    if (!proveedor) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El proveedor no existe.', 404);
    }

    if (dto.razonSocial !== undefined) {
      proveedor.razonSocial = dto.razonSocial.trim();
    }
    if (dto.nombreContacto !== undefined) {
      proveedor.nombreContacto = dto.nombreContacto;
    }
    if (dto.telefono !== undefined) {
      proveedor.telefono = dto.telefono;
    }
    if (dto.correo !== undefined) {
      proveedor.correo = dto.correo;
    }
    if (dto.direccion !== undefined) {
      proveedor.direccion = dto.direccion;
    }
    if (dto.ciudad !== undefined) {
      proveedor.ciudad = dto.ciudad;
    }
    if (dto.descripcion !== undefined) {
      proveedor.descripcion = dto.descripcion;
    }

    await this.repo.save(proveedor);
    return this.detalle(id, negocioId);
  }

  /** RN-08: un proveedor con productos activos no se puede desactivar. */
  async cambiarEstado(id: number, estado: 'ACTIVO' | 'INACTIVO', negocioId: number): Promise<Record<string, unknown>> {
    const proveedor = await this.repo.findOne({ where: { id, negocioId } });
    if (!proveedor) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El proveedor no existe.', 404);
    }

    if (estado === 'INACTIVO') {
      const productos = await this.productoRepo.count({
        where: { proveedorId: id, negocioId, estado: 'ACTIVO' },
      });
      if (productos > 0) {
        throw new AppError(
          CodigoError.ENTIDAD_EN_USO,
          'El proveedor tiene ' + productos + ' producto(s) activo(s). Reasignelos antes de desactivarlo.',
          409,
        );
      }
    }

    proveedor.estado = estado;
    await this.repo.save(proveedor);
    return this.detalle(id, negocioId);
  }

  private async verificarIdentificacionUnica(
    tipo: string,
    numero: string,
    negocioId: number,
    exceptoId: number | null,
  ): Promise<void> {
    const qb = this.repo
      .createQueryBuilder('p')
      .where('p.negocio_id = :negocioId', { negocioId })
      .andWhere('p.tipo_identificacion = :tipo', { tipo })
      .andWhere('p.numero_identificacion = :numero', { numero: numero.trim() });
    if (exceptoId) {
      qb.andWhere('p.id <> :exceptoId', { exceptoId });
    }
    if (await qb.getExists()) {
      throw new AppError(
        CodigoError.CONFLICTO,
        'Ya existe un proveedor con esa identificacion.',
        409,
        [{ campo: 'numeroIdentificacion', detalle: 'Identificacion repetida en este negocio' }],
      );
    }
  }

  private async conteoProductos(negocioId: number): Promise<Map<number, number>> {
    const filas = await this.productoRepo
      .createQueryBuilder('p')
      .select('p.proveedor_id', 'proveedorId')
      .addSelect('COUNT(p.id)', 'total')
      .where('p.negocio_id = :negocioId', { negocioId })
      .andWhere('p.estado = :estado', { estado: 'ACTIVO' })
      .groupBy('p.proveedor_id')
      .getRawMany<{ proveedorId: number; total: number }>();

    const mapa = new Map<number, number>();
    for (const fila of filas) {
      mapa.set(Number(fila.proveedorId), Number(fila.total));
    }
    return mapa;
  }
}
