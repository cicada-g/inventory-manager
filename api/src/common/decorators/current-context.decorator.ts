import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestConUsuario } from '../contexto/request-context';

/** Inyecta el contexto de la peticion (usuario, negocio, permisos). */
export const CurrentContext = createParamDecorator(
  (_datos: unknown, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest<RequestConUsuario>();
    if (!req.contexto) {
      throw new Error('CurrentContext usado en un endpoint sin sesion valida');
    }
    return req.contexto;
  },
);
