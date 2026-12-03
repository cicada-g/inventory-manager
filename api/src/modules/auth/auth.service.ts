import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { NegocioEntity } from '../../database/entities/negocio.entity';
import { RecuperacionContrasenaEntity } from '../../database/entities/recuperacion_contrasena.entity';
import { UsuarioEntity } from '../../database/entities/usuario.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { LoginDto } from './dto/login.dto';
import { RecuperarContrasenaDto, RestablecerContrasenaDto } from './dto/recuperacion.dto';
import { SeleccionarNegocioDto } from './dto/negocio.dto';
import { MailService } from './mail.service';
import { PermissionsService } from './permissions.service';
import { SessionsService } from './sessions.service';

export interface NegocioResumen {
  id: number;
  nombreComercial: string;
  nit: string;
  tipo: string;
  rol: string;
}

export interface RespuestaLogin {
  usuario: { id: number; nombre: string; apellidos: string; correo: string };
  negocios: NegocioResumen[];
  negocioActivo: NegocioResumen | null;
  requiereSeleccionNegocio: boolean;
}

/**
 * Hash señuelo: se compara contra el cuando el correo no existe, para que el
 * tiempo de respuesta sea el mismo exista o no la cuenta y no se pueda
 * enumerar usuarios por temporizacion (EX-01.1, EX-02.1).
 */
const HASH_SENUELO = '$2b$12$gESzJPI/dEo4RtMvtoriQucPc161MAs5ex9bvkZqWjp9Dm.AnEsMy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly cacheNegocios = new Map<number, { valor: { id: number; nombreComercial: string }; expira: number }>();

  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly usuarioRepo: Repository<UsuarioEntity>,
    @InjectRepository(UsuarioNegocioEntity)
    private readonly usuarioNegocioRepo: Repository<UsuarioNegocioEntity>,
    @InjectRepository(NegocioEntity)
    private readonly negocioRepo: Repository<NegocioEntity>,
    @InjectRepository(RecuperacionContrasenaEntity)
    private readonly recuperacionRepo: Repository<RecuperacionContrasenaEntity>,
    private readonly sesiones: SessionsService,
    private readonly permisos: PermissionsService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  // ---------------------------------------------------------------------
  // Inicio de sesion (RF-01, RF-02, RNF-11, RNF-13)
  // ---------------------------------------------------------------------
  async login(
    dto: LoginDto,
    ip: string | null,
    userAgent: string | null,
  ): Promise<{ respuesta: RespuestaLogin; token: string; expiraEn: Date; recordar: boolean }> {
    const correo = dto.correo.trim().toLowerCase();
    const usuario = await this.usuarioRepo.findOne({ where: { correo } });

    if (!usuario) {
      await bcrypt.compare(dto.contrasena, HASH_SENUELO);
      throw this.credencialesInvalidas();
    }

    if (usuario.estado === 'INACTIVO') {
      throw new AppError(
        CodigoError.CUENTA_INACTIVA,
        'La cuenta esta inactiva. Contacte al administrador del negocio.',
        403,
      );
    }

    const ahora = new Date();
    if (usuario.bloqueadoHasta && usuario.bloqueadoHasta.getTime() > ahora.getTime()) {
      const minutos = Math.ceil((usuario.bloqueadoHasta.getTime() - ahora.getTime()) / 60000);
      throw new AppError(
        CodigoError.CUENTA_BLOQUEADA,
        'La cuenta esta bloqueada temporalmente. Intente de nuevo en ' + minutos + ' minuto(s).',
        423,
      );
    }

    const coincide = await bcrypt.compare(dto.contrasena, usuario.hashContrasena);
    if (!coincide) {
      await this.registrarIntentoFallido(usuario);
      throw this.credencialesInvalidas();
    }

    // credenciales correctas: se reinicia el contador y se registra el acceso
    usuario.intentosFallidos = 0;
    usuario.bloqueadoHasta = null;
    usuario.ultimoAcceso = ahora;
    await this.usuarioRepo.save(usuario);

    const negocios = await this.listarNegocios(usuario.id);
    if (negocios.length === 0) {
      throw new AppError(
        CodigoError.SIN_NEGOCIO_ACTIVO,
        'No tiene ningun negocio asignado. Contacte al administrador.',
        403,
      );
    }

    const recordar = dto.recordar === true;
    const creada = await this.sesiones.crear(
      usuario.id,
      recordar,
      ip,
      userAgent,
      this.minutosInactividad(),
      this.diasRecordar(),
    );

    // si el usuario pertenece a un solo negocio, se activa de una vez (RF-04)
    let negocioActivo: NegocioResumen | null = null;
    if (negocios.length === 1) {
      negocioActivo = negocios[0];
      creada.sesion.negocioId = negocioActivo.id;
      await this.sesiones.actualizarNegocio(creada.sesion.tokenHash, negocioActivo.id);
    }

    return {
      respuesta: {
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          apellidos: usuario.apellidos,
          correo: usuario.correo,
        },
        negocios,
        negocioActivo,
        requiereSeleccionNegocio: negocios.length > 1,
      },
      token: creada.token,
      expiraEn: creada.sesion.expiraEn,
      recordar,
    };
  }

  private credencialesInvalidas(): AppError {
    return new AppError(
      CodigoError.CREDENCIALES_INVALIDAS,
      'Correo o contrasena incorrectos.',
      401,
    );
  }

  /** RNF-13: 5 intentos consecutivos bloquean la cuenta durante 15 minutos. */
  private async registrarIntentoFallido(usuario: UsuarioEntity): Promise<void> {
    const maximo = this.config.get<number>('MAX_LOGIN_ATTEMPTS', 5);
    const bloqueoMinutos = this.config.get<number>('LOCK_MINUTES', 15);

    usuario.intentosFallidos = (usuario.intentosFallidos ?? 0) + 1;
    if (usuario.intentosFallidos >= maximo) {
      usuario.bloqueadoHasta = new Date(Date.now() + bloqueoMinutos * 60 * 1000);
      this.logger.warn(
        'Cuenta bloqueada por intentos fallidos: usuario ' + usuario.id + ' hasta ' + usuario.bloqueadoHasta.toISOString(),
      );
    }
    await this.usuarioRepo.save(usuario);
  }

  // ---------------------------------------------------------------------
  // Negocios del usuario (RF-04) y cambio de negocio (RF-05)
  // ---------------------------------------------------------------------
  async listarNegocios(usuarioId: number): Promise<NegocioResumen[]> {
    const filas = await this.usuarioNegocioRepo
      .createQueryBuilder('un')
      .innerJoin('un.negocio', 'n')
      .innerJoin('n.tipoNegocio', 'tn')
      .innerJoin('un.rol', 'r')
      .select('n.id', 'id')
      .addSelect('n.nombreComercial', 'nombreComercial')
      .addSelect('n.nit', 'nit')
      .addSelect('tn.nombre', 'tipoNombre')
      .addSelect('r.nombre', 'rolNombre')
      .where('un.usuario_id = :usuarioId', { usuarioId })
      .andWhere('un.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('n.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('r.estado = :estado', { estado: 'ACTIVO' })
      .getRawMany();

    return filas.map((fila) => ({
      id: Number(fila.id),
      nombreComercial: String(fila.nombreComercial),
      nit: String(fila.nit),
      tipo: String(fila.tipoNombre),
      rol: String(fila.rolNombre),
    }));
  }

  async cambiarNegocio(
    usuarioId: number,
    dto: SeleccionarNegocioDto,
    tokenHash: string,
  ): Promise<NegocioResumen> {
    const vinculacion = await this.usuarioNegocioRepo.findOne({
      where: { usuarioId, negocioId: dto.negocioId, estado: 'ACTIVO' },
      relations: ['negocio', 'rol'],
    });

    if (!vinculacion || !vinculacion.negocio || vinculacion.negocio.estado !== 'ACTIVO') {
      // 404 y no 403: no se revela la existencia de negocios ajenos (RNF-15)
      throw new AppError(
        CodigoError.NO_ENCONTRADO,
        'El negocio no existe o no tiene acceso a el.',
        404,
      );
    }

    await this.sesiones.actualizarNegocio(tokenHash, dto.negocioId);
    this.permisos.invalidar(usuarioId, dto.negocioId);

    const negocios = await this.listarNegocios(usuarioId);
    const elegido = negocios.find((n) => n.id === dto.negocioId);
    return elegido ?? {
      id: vinculacion.negocio.id,
      nombreComercial: vinculacion.negocio.nombreComercial,
      nit: vinculacion.negocio.nit,
      tipo: '',
      rol: vinculacion.rol?.nombre ?? '',
    };
  }

  // ---------------------------------------------------------------------
  // Recuperacion de contrasena (RF-03, RN-14, RD-10)
  // ---------------------------------------------------------------------
  /** Respuesta identica exista o no la cuenta (EX-02.1). */
  async recuperar(dto: RecuperarContrasenaDto): Promise<{ mensaje: string }> {
    const mensaje =
      'Si el correo esta registrado, enviaremos un enlace para restablecer la contrasena.';

    const correo = dto.correo.trim().toLowerCase();
    const usuario = await this.usuarioRepo.findOne({ where: { correo } });

    if (!usuario || usuario.estado === 'INACTIVO') {
      this.logger.warn('Recuperacion solicitada para correo no registrado: ' + correo);
      return { mensaje };
    }

    // solo queda valido el enlace mas reciente (RN-14: un solo uso)
    await this.recuperacionRepo.update(
      { usuarioId: usuario.id, usado: 0 },
      { usado: 1, usadoEn: new Date() },
    );

    const token = randomBytes(32).toString('base64url');
    const minutos = this.config.get<number>('RECUPERACION_MINUTOS', 30);

    await this.recuperacionRepo.save(
      this.recuperacionRepo.create({
        usuarioId: usuario.id,
        tokenHash: SessionsService.hashToken(token),
        expiraEn: new Date(Date.now() + minutos * 60 * 1000),
        usado: 0,
        usadoEn: null,
      }),
    );

    const base = this.config.get<string>('APP_URL', 'http://localhost:8080');
    await this.mail.enviarRecuperacion(usuario.correo, base + '/restablecer?token=' + token);

    return { mensaje };
  }

  async restablecer(dto: RestablecerContrasenaDto): Promise<{ mensaje: string }> {
    const registro = await this.recuperacionRepo.findOne({
      where: { tokenHash: SessionsService.hashToken(dto.token) },
    });

    const ahora = new Date();
    if (
      !registro ||
      registro.usado === 1 ||
      registro.expiraEn.getTime() <= ahora.getTime()
    ) {
      throw new AppError(
        CodigoError.VALIDACION,
        'El enlace no es valido o ha expirado.',
        400,
        [{ campo: 'token', detalle: 'Solicite un nuevo enlace de recuperacion' }],
      );
    }

    const usuario = await this.usuarioRepo.findOne({ where: { id: registro.usuarioId } });
    if (!usuario) {
      throw new AppError(
        CodigoError.NO_ENCONTRADO,
        'El enlace no es valido o ha expirado.',
        404,
      );
    }

    // RN-14: la nueva contrasena no puede ser igual a la anterior
    if (await bcrypt.compare(dto.nuevaContrasena, usuario.hashContrasena)) {
      throw new AppError(
        CodigoError.REGLA_NEGOCIO,
        'La nueva contrasena debe ser distinta de la anterior.',
        422,
        [{ campo: 'nuevaContrasena', detalle: 'Debe ser distinta de la contrasena actual' }],
      );
    }

    const coste = this.config.get<number>('BCRYPT_COST', 12);
    usuario.hashContrasena = await bcrypt.hash(dto.nuevaContrasena, coste);
    usuario.intentosFallidos = 0;
    usuario.bloqueadoHasta = null;
    await this.usuarioRepo.save(usuario);

    registro.usado = 1;
    registro.usadoEn = ahora;
    await this.recuperacionRepo.save(registro);

    // cambiar la contrasena cierra todas las sesiones abiertas (HU-04)
    await this.sesiones.destruirPorUsuario(usuario.id);

    return { mensaje: 'La contrasena se actualizo correctamente.' };
  }

  // ---------------------------------------------------------------------
  // Perfil (RF-54)
  // ---------------------------------------------------------------------
  async perfil(usuarioId: number): Promise<{
    usuario: { id: number; nombre: string; apellidos: string; correo: string };
    ultimoAcceso: Date | null;
  }> {
    const usuario = await this.usuarioRepo.findOne({ where: { id: usuarioId } });
    if (!usuario) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'Usuario no encontrado.', 404);
    }
    return {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
      },
      ultimoAcceso: usuario.ultimoAcceso,
    };
  }

  /**
   * Nombre del negocio por id. Lo usa el guard de sesion para el contexto.
   *
   * Va con cache: el nombre comercial cambia muy pocas veces y consultarlo en
   * cada peticion suma una lectura sin，带来 nada.
   */
  async datosNegocio(negocioId: number): Promise<{ id: number; nombreComercial: string } | null> {
    const cacheado = this.cacheNegocios.get(negocioId);
    if (cacheado && cacheado.expira > Date.now()) {
      return cacheado.valor;
    }

    const negocio = await this.negocioRepo.findOne({ where: { id: negocioId } });
    if (!negocio) {
      return null;
    }

    const valor = { id: negocio.id, nombreComercial: negocio.nombreComercial };
    this.cacheNegocios.set(negocioId, { valor, expira: Date.now() + 60_000 });
    return valor;
  }

  /** Estado de la cuenta: sirve para cerrar las sesiones de un usuario desactivado. */
  async estadoCuenta(usuarioId: number): Promise<'ACTIVO' | 'INACTIVO' | null> {
    const usuario = await this.usuarioRepo.findOne({ where: { id: usuarioId } });
    return usuario ? usuario.estado : null;
  }

  private minutosInactividad(): number {
    return this.config.get<number>('SESSION_TTL_MINUTES', 30);
  }

  private diasRecordar(): number {
    return this.config.get<number>('SESSION_TTL_REMEMBER_DAYS', 7);
  }
}
