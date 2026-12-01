import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RolEntity } from '../../database/entities/rol.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';

export interface RolYPermisos {
  rolId: number;
  rolNombre: string;
  permisos: Set<string>;
}

/**
 * Resuelve el rol del usuario en el negocio activo y sus permisos (RF-07, RF-45).
 *
 * El filtro WHERE aplica el invariante de aislamiento: el rol debe ser
 * predeterminado (negocio_id NULL) o del mismo negocio. Un rol de otro negocio
 * nunca resuelve permisos, asi que la fuga entre negocios no depende solo de
 * la disciplina del codigo.
 */
@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);
  private readonly cache = new Map<string, { valor: RolYPermisos; expira: number }>();
  private readonly ttlMs = 30_000;

  constructor(
    @InjectRepository(UsuarioNegocioEntity)
    private readonly usuarioNegocioRepo: Repository<UsuarioNegocioEntity>,
    @InjectRepository(RolEntity)
    private readonly rolRepo: Repository<RolEntity>,
  ) {}

  async resolver(usuarioId: number, negocioId: number): Promise<RolYPermisos | null> {
    const clave = usuarioId + ':' + negocioId;
    const guardado = this.cache.get(clave);
    if (guardado && guardado.expira > Date.now()) {
      return guardado.valor;
    }

    const vinculacion = await this.usuarioNegocioRepo.findOne({
      where: { usuarioId, negocioId, estado: 'ACTIVO' },
      relations: ['rol'],
    });

    if (!vinculacion || !vinculacion.rol) {
      this.cache.delete(clave);
      return null;
    }

    const rol = vinculacion.rol;
    if (rol.estado !== 'ACTIVO') {
      return null;
    }
    // invariante: el rol debe ser predeterminado o del mismo negocio
    if (rol.negocioId !== null && rol.negocioId !== negocioId) {
      this.logger.error(
        'Rol de otro negocio asignado al usuario ' + usuarioId + ' en el negocio ' + negocioId,
      );
      return null;
    }

    const permisos = new Set<string>();
    const asignaciones = await this.rolRepo
      .createQueryBuilder('rol')
      .innerJoin('rol_permiso', 'rp', 'rp.rol_id = rol.id')
      .innerJoin('permiso', 'p', 'p.id = rp.permiso_id')
      .select('p.modulo', 'modulo')
      .addSelect('p.accion', 'accion')
      .where('rol.id = :rolId', { rolId: rol.id })
      .getRawMany<{ modulo: string; accion: string }>();

    for (const asignacion of asignaciones) {
      permisos.add(asignacion.modulo + ':' + asignacion.accion);
    }

    const valor: RolYPermisos = { rolId: rol.id, rolNombre: rol.nombre, permisos };
    this.cache.set(clave, { valor, expira: Date.now() + this.ttlMs });
    return valor;
  }

  /** Se llama al cambiar de negocio, al cerrar sesion o al editar permisos de un rol. */
  invalidar(usuarioId: number, negocioId: number): void {
    this.cache.delete(usuarioId + ':' + negocioId);
  }

  invalidarTodo(): void {
    this.cache.clear();
  }
}
