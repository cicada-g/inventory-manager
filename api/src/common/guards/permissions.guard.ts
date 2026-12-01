import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { CodigoError } from '../codigos-error';
import { AppError } from '../errors/app-error';
import { RequestConUsuario } from '../contexto/request-context';

/**
 * Guard global de permisos (AD-08, RNF-14).
 *
 * Los permisos se verifican en el servidor en cada operacion. Ocultar un boton
 * en la interfaz NO es lo mismo: aqui es donde se decide de verdad.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const requeridos = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    if (!requeridos || requeridos.length === 0) {
      return true;
    }

    const peticion = contexto.switchToHttp().getRequest<RequestConUsuario>();
    const ctx = peticion.contexto;

    if (!ctx) {
      throw new AppError(CodigoError.SESION_INVALIDA, 'Debe iniciar sesion.', 401);
    }

    const faltantes = requeridos.filter((permiso) => !ctx.permisos.has(permiso));
    if (faltantes.length > 0) {
      throw new AppError(
        CodigoError.SIN_PERMISOS,
        'No tiene permisos para realizar esta accion.',
        403,
        faltantes.map((permiso) => ({ campo: 'permisos', detalle: 'Falta el permiso ' + permiso })),
      );
    }

    return true;
  }
}
