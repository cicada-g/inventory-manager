import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ALLOW_NO_BUSINESS_KEY } from '../decorators/allow-no-business.decorator';
import { CodigoError } from '../codigos-error';
import { AppError } from '../errors/app-error';
import { RequestConUsuario } from '../contexto/request-context';
import { AuthService } from '../../modules/auth/auth.service';
import { COOKIE_SESION, SessionsService } from '../../modules/auth/sessions.service';
import { PermissionsService } from '../../modules/auth/permissions.service';

/**
 * Guard global de sesion (T-01).
 *
 * Cierra por defecto: si no hay sesion valida, la peticion se rechaza. Y si
 * la sesion no tiene negocio activo, tambien se rechaza, salvo que el
 * endpoint lo autorice con @AllowNoBusiness(). Asi ningun endpoint puede
 * devolver datos cruzados entre negocios por olvido (RNF-15).
 *
 * Al ser un guard global depende de SERVICIOS y no de repositorios: los
 * repositorios viven en el scope de su modulo y no se pueden inyectar aqui.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sesiones: SessionsService,
    private readonly permisos: PermissionsService,
    private readonly config: ConfigService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const objetivos = [contexto.getHandler(), contexto.getClass()];

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, objetivos)) {
      return true;
    }

    const peticion = contexto.switchToHttp().getRequest<RequestConUsuario>();
    const token = peticion.cookies ? peticion.cookies[COOKIE_SESION] : undefined;

    if (!token) {
      throw new AppError(CodigoError.SESION_INVALIDA, 'Debe iniciar sesion.', 401);
    }

    const sesion = await this.sesiones.validarYRenovar(
      token,
      this.config.get<number>('SESSION_TTL_MINUTES', 30),
      this.config.get<number>('SESSION_TTL_REMEMBER_DAYS', 7),
    );

    if (!sesion) {
      throw new AppError(
        CodigoError.SESION_EXPIRADA,
        'La sesion expiro por inactividad. Inicie sesion de nuevo.',
        401,
      );
    }

    const estado = await this.auth.estadoCuenta(sesion.usuarioId);
    if (estado === null) {
      throw new AppError(CodigoError.SESION_INVALIDA, 'Debe iniciar sesion.', 401);
    }
    if (estado !== 'ACTIVO') {
      // al desactivar un usuario se cierran sus sesiones (HU-30)
      await this.sesiones.destruirPorUsuario(sesion.usuarioId);
      throw new AppError(
        CodigoError.CUENTA_INACTIVA,
        'La cuenta esta inactiva. Contacte al administrador del negocio.',
        403,
      );
    }

    const perfil = await this.auth.perfil(sesion.usuarioId);
    const usuario = perfil.usuario;

    const negocioId = sesion.negocioId;
    const permiteSinNegocio = this.reflector.getAllAndOverride<boolean>(
      ALLOW_NO_BUSINESS_KEY,
      objetivos,
    );

    if (!negocioId && !permiteSinNegocio) {
      throw new AppError(
        CodigoError.SIN_NEGOCIO_ACTIVO,
        'Seleccione un negocio para continuar.',
        403,
      );
    }

    let rolNombre: string | null = null;
    let permisos = new Set<string>();

    if (negocioId) {
      const resolucion = await this.permisos.resolver(usuario.id, negocioId);
      if (!resolucion) {
        throw new AppError(
          CodigoError.SIN_PERMISOS,
          'No tiene un rol activo en el negocio seleccionado.',
          403,
        );
      }
      rolNombre = resolucion.rolNombre;
      permisos = resolucion.permisos;
    }

    const negocio = negocioId ? await this.auth.datosNegocio(negocioId) : null;

    peticion.contexto = {
      sessionId: sesion.tokenHash,
      usuarioId: usuario.id,
      correo: usuario.correo,
      nombreCompleto: usuario.nombre + ' ' + usuario.apellidos,
      negocioId: negocioId,
      negocioNombre: negocio ? negocio.nombreComercial : null,
      rolId: null,
      rolNombre,
      permisos,
      recordar: sesion.recordar === 1,
      ip: peticion.ip ?? null,
      userAgent: peticion.headers?.['user-agent'] ?? null,
    };

    return true;
  }
}
