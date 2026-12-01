import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { RolEntity } from '../../database/entities/rol.entity';
import { UsuarioEntity } from '../../database/entities/usuario.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { ActualizarUsuarioDto, CrearUsuarioDto } from './dto/usuarios.dto';

/**
 * Usuarios del negocio (RF-39 a RF-42).
 *
 * El usuario es global (el correo es unico en el sistema) y su rol se asigna
 * por negocio mediante `usuario_negocio` (RD-04, RN-04).
 *
 * Regla RN-09: el ultimo administrador activo de un negocio no se puede
 * desactivar ni cambiar de rol; si no, el negocio se quedaria sin quien lo
 * administre.
 */
@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly usuarioRepo: Repository<UsuarioEntity>,
    @InjectRepository(UsuarioNegocioEntity)
    private readonly vinculoRepo: Repository<UsuarioNegocioEntity>,
    @InjectRepository(RolEntity)
    private readonly rolRepo: Repository<RolEntity>,
    private readonly config: ConfigService,
  ) {}

  async listar(
    filtros: { busqueda?: string; estado?: string },
    paginacion: PaginacionDto,
    negocioId: number,
  ): Promise<{ total: number; pagina: number; size: number; usuarios: Record<string, unknown>[] }> {
    const qb = this.vinculoRepo
      .createQueryBuilder('un')
      .innerJoinAndSelect('un.usuario', 'u')
      .innerJoinAndSelect('un.rol', 'r')
      .where('un.negocio_id = :negocioId', { negocioId });

    if (filtros.busqueda) {
      qb.andWhere('(u.nombre LIKE :busqueda OR u.apellidos LIKE :busqueda OR u.correo LIKE :busqueda)', {
        busqueda: '%' + filtros.busqueda + '%',
      });
    }
    if (filtros.estado) {
      qb.andWhere('un.estado = :estado', { estado: filtros.estado });
    }

    const total = await qb.getCount();
    const vinculos = await qb
      .orderBy('u.nombre', 'ASC')
      .skip(paginacion.limite)
      .take(paginacion.size)
      .getMany();

    return {
      total,
      pagina: paginacion.page,
      size: paginacion.size,
      usuarios: vinculos.map((vinculo) => this.presentar(vinculo)),
    };
  }

  async detalle(id: number, negocioId: number): Promise<Record<string, unknown>> {
    const vinculo = await this.buscarVinculo(id, negocioId);
    return this.presentar(vinculo);
  }

  async crear(dto: CrearUsuarioDto, negocioId: number): Promise<Record<string, unknown>> {
    const correo = dto.correo.trim().toLowerCase();

    const existente = await this.usuarioRepo.findOne({ where: { correo } });
    if (existente) {
      throw new AppError(
        CodigoError.CONFLICTO,
        'El correo ya esta registrado en el sistema.',
        409,
        [{ campo: 'correo', detalle: 'Correo repetido' }],
      );
    }

    const rol = await this.buscarRol(dto.rolId, negocioId);

    const usuario = await this.usuarioRepo.save(
      this.usuarioRepo.create({
        nombre: dto.nombre.trim(),
        apellidos: dto.apellidos.trim(),
        correo,
        telefono: dto.telefono ?? null,
        hashContrasena: await bcrypt.hash(dto.contrasena, this.costeBcrypt()),
        intentosFallidos: 0,
        bloqueadoHasta: null,
        estado: dto.activo === false ? 'INACTIVO' : 'ACTIVO',
        ultimoAcceso: null,
      }),
    );

    const vinculo = await this.vinculoRepo.save(
      this.vinculoRepo.create({
        usuarioId: usuario.id,
        negocioId,
        rolId: rol.id,
        fechaVinculacion: new Date().toISOString().slice(0, 10),
        estado: dto.activo === false ? 'INACTIVO' : 'ACTIVO',
      }),
    );

    // save() no carga las relaciones: se asignan para poder presentar la respuesta
    vinculo.usuario = usuario;
    vinculo.rol = rol;

    return this.presentar(vinculo);
  }

  async actualizar(
    id: number,
    dto: ActualizarUsuarioDto,
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const vinculo = await this.buscarVinculo(id, negocioId);
    const usuario = vinculo.usuario as UsuarioEntity;

    if (dto.correo !== undefined) {
      const correo = dto.correo.trim().toLowerCase();
      if (correo !== usuario.correo) {
        const otro = await this.usuarioRepo.findOne({ where: { correo } });
        if (otro && otro.id !== usuario.id) {
          throw new AppError(
            CodigoError.CONFLICTO,
            'El correo ya esta registrado en el sistema.',
            409,
            [{ campo: 'correo', detalle: 'Correo repetido' }],
          );
        }
        usuario.correo = correo;
      }
    }

    if (dto.nombre !== undefined) {
      usuario.nombre = dto.nombre.trim();
    }
    if (dto.apellidos !== undefined) {
      usuario.apellidos = dto.apellidos.trim();
    }
    if (dto.telefono !== undefined) {
      usuario.telefono = dto.telefono;
    }
    if (dto.contrasena !== undefined) {
      usuario.hashContrasena = await bcrypt.hash(dto.contrasena, this.costeBcrypt());
      usuario.intentosFallidos = 0;
      usuario.bloqueadoHasta = null;
    }

    if (dto.rolId !== undefined && dto.rolId !== vinculo.rolId) {
      await this.verificarNoEsUltimoAdmin(vinculo, negocioId);
      const rol = await this.buscarRol(dto.rolId, negocioId);
      vinculo.rolId = rol.id;
    }

    await this.usuarioRepo.save(usuario);
    await this.vinculoRepo.save(vinculo);

    vinculo.usuario = usuario;

    return this.presentar(vinculo);
  }

  /** RN-09: el ultimo administrador activo no se puede desactivar. */
  async cambiarEstado(
    id: number,
    estado: 'ACTIVO' | 'INACTIVO',
    negocioId: number,
  ): Promise<Record<string, unknown>> {
    const vinculo = await this.buscarVinculo(id, negocioId);

    if (estado === 'INACTIVO') {
      await this.verificarNoEsUltimoAdmin(vinculo, negocioId);
      vinculo.estado = 'INACTIVO';
      vinculo.usuario!.estado = 'INACTIVO';
    } else {
      vinculo.estado = 'ACTIVO';
      vinculo.usuario!.estado = 'ACTIVO';
    }

    await this.usuarioRepo.save(vinculo.usuario as UsuarioEntity);
    await this.vinculoRepo.save(vinculo);

    return this.presentar(vinculo);
  }

  // -----------------------------------------------------------------
  // Ayudantes privados
  // -----------------------------------------------------------------
  private async buscarVinculo(usuarioId: number, negocioId: number): Promise<UsuarioNegocioEntity> {
    const vinculo = await this.vinculoRepo.findOne({
      where: { usuarioId, negocioId },
      relations: ['usuario', 'rol'],
    });

    if (!vinculo) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'El usuario no existe en este negocio.', 404);
    }
    return vinculo;
  }

  /** El rol debe ser del negocio o un rol predeterminado. */
  private async buscarRol(rolId: number, negocioId: number): Promise<RolEntity> {
    const rol = await this.rolRepo.findOne({ where: { id: rolId } });

    if (!rol || rol.estado !== 'ACTIVO') {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El rol no existe o esta inactivo.',
        422,
        [{ campo: 'rolId', detalle: 'Rol no disponible' }],
      );
    }

    if (rol.negocioId !== null && rol.negocioId !== negocioId) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'El rol pertenece a otro negocio.',
        422,
        [{ campo: 'rolId', detalle: 'Rol de otro negocio' }],
      );
    }

    return rol;
  }

  /**
   * RN-09: el ultimo administrador activo del negocio no puede desactivarse
   * ni cambiar de rol: el negocio se quedaria sin administracion.
   */
  private async verificarNoEsUltimoAdmin(vinculo: UsuarioNegocioEntity, negocioId: number): Promise<void> {
    const rol = vinculo.rol;
    if (!rol || rol.nombre !== 'ADMINISTRADOR') {
      return;
    }

    const administradores = await this.vinculoRepo
      .createQueryBuilder('un')
      .innerJoin('un.rol', 'r')
      .where('un.negocio_id = :negocioId', { negocioId })
      .andWhere('un.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('r.nombre = :rol', { rol: 'ADMINISTRADOR' })
      .getMany();

    const otros = administradores.filter((otro) => otro.id !== vinculo.id);

    if (otros.length === 0) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'No se puede desactivar ni cambiar de rol al ultimo administrador del negocio.',
        422,
        [{ campo: 'rolId', detalle: 'Debe quedar al menos un administrador activo' }],
      );
    }
  }

  private presentar(vinculo: UsuarioNegocioEntity): Record<string, unknown> {
    const usuario = vinculo.usuario;
    const rol = vinculo.rol;
    return {
      id: usuario?.id ?? vinculo.usuarioId,
      nombre: usuario?.nombre ?? null,
      apellidos: usuario?.apellidos ?? null,
      nombreCompleto: usuario ? usuario.nombre + ' ' + usuario.apellidos : null,
      correo: usuario?.correo ?? null,
      telefono: usuario?.telefono ?? null,
      rolId: rol?.id ?? vinculo.rolId,
      rol: rol?.nombre ?? null,
      fechaVinculacion: vinculo.fechaVinculacion,
      ultimoAcceso: usuario?.ultimoAcceso ?? null,
      estado: vinculo.estado,
    };
  }

  private costeBcrypt(): number {
    return this.config.get<number>('BCRYPT_COST', 12);
  }
}
