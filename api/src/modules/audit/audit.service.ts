import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { BitacoraActividadEntity } from '../../database/entities/bitacora_actividad.entity';
import { PaginacionDto } from '../../common/dto/paginacion.dto';

export interface RegistroAuditoria {
  negocioId: number | null;
  usuarioId: number | null;
  usuarioEmail: string | null;
  accion: string;
  entidad: string;
  entidadId: number | null;
  descripcion?: string;
  datosAntes?: Record<string, unknown> | null;
  datosDespues?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * Bitacora de auditoria (RF-55, RNF-19, AD-12).
 * Solo se inserta: la tabla no tiene Actualizar ni Borrar en la aplicacion.
 *
 * Si se entrega un manager, la escritura ocurre dentro de esa transaccion: el
 * registro y el movimiento se confirman juntos o se revierten juntos.
 */
@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(BitacoraActividadEntity)
    private readonly repo: Repository<BitacoraActividadEntity>,
  ) {}

  async registrar(registro: RegistroAuditoria, manager?: EntityManager): Promise<void> {
    const datos = {
      negocioId: registro.negocioId,
      usuarioId: registro.usuarioId,
      usuarioEmail: registro.usuarioEmail,
      accion: registro.accion,
      entidad: registro.entidad,
      entidadId: registro.entidadId,
      descripcion: registro.descripcion ?? null,
      datosAntes: registro.datosAntes ?? null,
      datosDespues: registro.datosDespues ?? null,
      ip: registro.ip ?? null,
      userAgent: registro.userAgent ?? null,
    };

    if (manager) {
      await manager.getRepository(BitacoraActividadEntity).insert(datos);
      return;
    }

    await this.repo.insert(datos);
  }

  /** Consulta de la bitacora: solo lectura (RNF-19). */
  async listar(
    negocioId: number,
    paginacion: PaginacionDto,
  ): Promise<{ total: number; pagina: number; size: number; registros: Record<string, unknown>[] }> {
    const qb = this.repo
      .createQueryBuilder('b')
      .where('b.negocio_id = :negocioId', { negocioId });

    const total = await qb.getCount();
    const registros = await qb
      .orderBy('b.id', 'DESC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      registros: registros.map((registro) => ({
        id: Number(registro.id),
        accion: registro.accion,
        entidad: registro.entidad,
        entidadId: registro.entidadId,
        descripcion: registro.descripcion,
        usuario: registro.usuarioEmail,
        fecha: registro.creadaEn,
      })),
    };
  }
}
