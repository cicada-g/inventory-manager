import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PermisoEntity } from '../../database/entities/permiso.entity';
import { RolEntity } from '../../database/entities/rol.entity';
import { RolPermisoEntity } from '../../database/entities/rol_permiso.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { PermissionsService } from '../auth/permissions.service';
import { ActualizarPermisosDto, CrearRolDto } from './dto/roles.dto';

/**
 * Roles y matriz de permisos (RF-43 a RF-46).
 *
 * Los roles predeterminados estan en todos los negocios y no se pueden
 * eliminar (RF-46). Los roles propios de un negocio si se pueden eliminar,
 * pero solo si no tienen usuarios (RN-32.3).
 *
 * RN-10: conceder 'crear', 'editar' o 'eliminar' de un modulo exige
 * tener tambien 'consultar' de ese mismo modulo.
 */
@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(RolEntity)
    private readonly rolRepo: Repository<RolEntity>,
    @InjectRepository(RolPermisoEntity)
    private readonly rolPermisoRepo: Repository<RolPermisoEntity>,
    @InjectRepository(PermisoEntity)
    private readonly permisoRepo: Repository<PermisoEntity>,
    @InjectRepository(UsuarioNegocioEntity)
    private readonly vinculoRepo: Repository<UsuarioNegocioEntity>,
    private readonly permisos: PermissionsService,
  ) {}

  async listar(
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; roles: Record<string, unknown>[] }> {
    const qb = this.rolRepo
      .createQueryBuilder('r')
      .where('(r.negocio_id = :negocioId OR r.negocio_id IS NULL)', { negocioId });

    const total = await qb.getCount();
    const roles = await qb
      .orderBy('r.es_predeterminado', 'DESC')
      .addOrderBy('r.nombre', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    const usuariosPorRol = await this.conteoUsuarios(negocioId);

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      roles: roles.map((rol) => ({
        id: rol.id,
        nombre: rol.nombre,
        descripcion: rol.descripcion,
        esPredeterminado: rol.esPredeterminado === 1,
        negocioId: rol.negocioId,
        usuarios: usuariosPorRol.get(rol.id) ?? 0,
        estado: rol.estado,
      })),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const rol = await this.buscarRol(id, negocioId);
    const permisos = await this.permisosDeRol(rol.id);
    const usuarios = await this.vinculoRepo.count({ where: { rolId: id, negocioId } });

    return {
      id: rol.id,
      nombre: rol.nombre,
      descripcion: rol.descripcion,
      esPredeterminado: rol.esPredeterminado === 1,
      usuarios,
      permisos,
      estado: rol.estado,
    };
  }

  async crear(dto: CrearRolDto, negocioId: number): Promise<Record<string, unknown>> {
    const nombre = dto.nombre.trim();

    const repetido = await this.rolRepo
      .createQueryBuilder('r')
      .where('r.negocio_id = :negocioId', { negocioId })
      .andWhere('r.nombre = :nombre', { nombre })
      .getExists();

    if (repetido) {
      throw new AppError(
        CodigoError.CONFLICTO,
        'Ya existe un rol con ese nombre en este negocio.',
        409,
        [{ campo: 'nombre', detalle: 'Nombre repetido' }],
      );
    }

    const rol = await this.rolRepo.save(
      this.rolRepo.create({
        negocioId,
        nombre,
        descripcion: dto.descripcion ?? null,
        esPredeterminado: 0,
        estado: 'ACTIVO',
      }),
    );

    return this.detalle(rol.id, negocioId);
  }

  /** Catalogo completo de permisos, agrupado por modulo (para la matriz). */
  async catalogoPermisos(): Promise<{ modulos: Record<string, unknown>[] }> {
    const permisos = await this.permisoRepo
      .createQueryBuilder('p')
      .orderBy('p.modulo', 'ASC')
      .addOrderBy('p.accion', 'ASC')
      .getMany();

    const grupos = new Map<string, { modulo: string; permisos: { clave: string; accion: string; descripcion: string | null }[] }>();

    for (const permiso of permisos) {
      if (!grupos.has(permiso.modulo)) {
        grupos.set(permiso.modulo, { modulo: permiso.modulo, permisos: [] });
      }
      grupos.get(permiso.modulo)!.permisos.push({
        clave: permiso.clave,
        accion: permiso.accion,
        descripcion: permiso.descripcion,
      });
    }

    return { modulos: Array.from(grupos.values()) };
  }

  async permisosDeRol(rolId: number): Promise<string[]> {
    const asignaciones = await this.rolPermisoRepo
      .createQueryBuilder('rp')
      .innerJoin('permiso', 'p', 'p.id = rp.permiso_id')
      .select('p.modulo', 'modulo')
      .addSelect('p.accion', 'accion')
      .where('rp.rol_id = :rolId', { rolId })
      .getRawMany<{ modulo: string; accion: string }>();

    return asignaciones.map((a) => a.modulo + ':' + a.accion);
  }

  /** Configura la matriz de permisos de un rol (RF-45). */
  async actualizarPermisos(
    id: number,
    dto: ActualizarPermisosDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const rol = await this.buscarRol(id, negocioId);

    const solicitados = Array.from(new Set(dto.permisos.map((p) => p.trim().toUpperCase())));

    // los permisos tienen que existir en el catalogo
    const validos = await this.permisoRepo
      .createQueryBuilder('p')
      .where('CONCAT(p.modulo, \':\', p.accion) IN (:...claves)', { claves: solicitados })
      .getMany();

    const clavesValidas = validos.map((p) => p.clave);
    const desconocidos = solicitados.filter((p) => !clavesValidas.includes(p));

    if (desconocidos.length > 0) {
      throw new AppError(
        CodigoError.VALIDACION,
        'Hay permisos que no existen en el catalogo: ' + desconocidos.join(', '),
        400,
        [{ campo: 'permisos', detalle: 'Permisos desconocidos: ' + desconocidos.join(', ') }],
      );
    }

    // RN-10: crear, editar o eliminar exigen consultar en el mismo modulo
    const modulosConAccion = new Set(
      clavesValidas
        .filter((clave) => !clave.endsWith(':CONSULTAR'))
        .map((clave) => clave.split(':')[0]),
    );

    const sinConsultar = Array.from(modulosConAccion).filter(
      (modulo) => !clavesValidas.includes(modulo + ':CONSULTAR'),
    );

    if (sinConsultar.length > 0) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'Un permiso de accion exige tambien el permiso de consulta del mismo modulo.',
        422,
        sinConsultar.map((modulo) => ({
          campo: 'permisos',
          detalle: 'Falta ' + modulo + ':CONSULTAR',
        })),
      );
    }

    await this.rolPermisoRepo.delete({ rolId: rol.id });

    if (clavesValidas.length > 0) {
      const asignaciones = validos.map((permiso) =>
        this.rolPermisoRepo.create({ rolId: rol.id, permisoId: permiso.id }),
      );
      await this.rolPermisoRepo.save(asignaciones);
    }

    // la cache de permisos queda obsoleta: se invalida (SDD 6.2)
    this.permisos.invalidarTodo();

    return this.detalle(id, negocioId);
  }

  /**
   * Elimina un rol personalizado sin usuarios (RF-46, RN-32.3).
   * Los roles predeterminados no se pueden eliminar: estan en todos los
   * negocios.
   */
  async eliminar(id: number, negocioId: number): Promise<{ mensaje: string }> {
    const rol = await this.buscarRol(id, negocioId);

    if (rol.esPredeterminado === 1 || rol.negocioId === null) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'Los roles predeterminados no se pueden eliminar.',
        422,
      );
    }

    if (rol.negocioId !== negocioId) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El rol no existe.', 404);
    }

    const usuarios = await this.vinculoRepo.count({ where: { rolId: id } });
    if (usuarios > 0) {
      throw new AppError(
        CodigoError.ENTIDAD_EN_USO,
        'El rol tiene ' + usuarios + ' usuario(s) asignado(s).',
        409,
      );
    }

    await this.rolPermisoRepo.delete({ rolId: id });
    await this.rolRepo.delete({ id });
    this.permisos.invalidarTodo();

    return { mensaje: 'Rol eliminado correctamente.' };
  }

  // -----------------------------------------------------------------
  // Ayudantes privados
  // -----------------------------------------------------------------
  private async buscarRol(id: number, negocioId: number): Promise<RolEntity> {
    const rol = await this.rolRepo.findOne({ where: { id } });

    if (!rol) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El rol no existe.', 404);
    }

    if (rol.negocioId !== null && rol.negocioId !== negocioId) {
      // un rol de otro negocio no se revela: 404, no 403 (RNF-15)
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El rol no existe.', 404);
    }

    return rol;
  }

  private async conteoUsuarios(negocioId: number): Promise<Map<number, number>> {
    const filas = await this.vinculoRepo
      .createQueryBuilder('un')
      .select('un.rol_id', 'rolId')
      .addSelect('COUNT(un.id)', 'total')
      .where('un.negocio_id = :negocioId', { negocioId })
      .groupBy('un.rol_id')
      .getRawMany<{ rolId: number; total: number }>();

    const mapa = new Map<number, number>();
    for (const fila of filas) {
      mapa.set(Number(fila.rolId), Number(fila.total));
    }
    return mapa;
  }
}
