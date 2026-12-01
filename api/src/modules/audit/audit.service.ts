import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BitacoraActividadEntity } from '../../database/entities/bitacora_actividad.entity';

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
 */
@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(BitacoraActividadEntity)
    private readonly repo: Repository<BitacoraActividadEntity>,
  ) {}

  async registrar(registro: RegistroAuditoria): Promise<void> {
    await this.repo.insert({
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
    });
  }
}
