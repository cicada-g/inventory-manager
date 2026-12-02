import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AUDIT_KEY, MetadatosAuditoria } from '../decorators/audit.decorator';
import { AUDIT_IN_TRANSACTION_KEY } from '../decorators/audit-in-transaction.decorator';
import { RequestConUsuario } from '../contexto/request-context';
import { AuditService } from '../../modules/audit/audit.service';

/**
 * Describe la accion de forma legible para la bitacora.
 * Sin esto, el tablero mostraria codigos como 'EDITAR' en vez de una frase.
 */
function descripciónLegible(metadatos: MetadatosAuditoria): string {
  const acciones: Record<string, string> = {
    CREAR: 'Se creó',
    EDITAR: 'Se editó',
    ELIMINAR: 'Se eliminó',
    DESACTIVAR: 'Se desactivó',
    REACTIVAR: 'Se reactivó',
    ANULAR: 'Se anuló',
    CAMBIAR_ESTADO: 'Se cambió el estado de',
    CAMBIAR_NEGOCIO_ACTIVO: 'Se cambió el negocio activo a',
    EDITAR_PERMISOS: 'Se editaron los permisos de',
    CERRAR: 'Se cerró',
  };

  const verbo = acciones[metadatos.accion] ?? metadatos.accion;
  return verbo + ' ' + metadatos.entidad.toLowerCase();
}

/**
 * Interceptor global de auditoria (AD-12).
 *
 * Registra toda operacion marcada con @Audit() una vez la peticion termina
 * bien. Si la escritura de la bitacora falla, NO se revierte la operacion de
 * negocio: el cambio ya estaba confirmado y fallar la respuesta haria que el
 * usuario reintentara y duplicara la operacion. Se registra el error critico.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly auditoria: AuditService,
  ) {}

  intercept(contexto: ExecutionContext, siguiente: CallHandler): Observable<unknown> {
    const objetivos = [contexto.getHandler(), contexto.getClass()];
    const metadatos = this.reflector.getAllAndOverride<MetadatosAuditoria>(AUDIT_KEY, objetivos);

    if (!metadatos) {
      return siguiente.handle();
    }

    // la auditoria ya se escribio dentro de la transaccion de la operacion
    if (this.reflector.getAllAndOverride<boolean>(AUDIT_IN_TRANSACTION_KEY, objetivos)) {
      return siguiente.handle();
    }

    return siguiente.handle().pipe(
      tap({
        next: (resultado: unknown) => {
          const peticion = contexto.switchToHttp().getRequest<RequestConUsuario>();
          const ctx = peticion.contexto;

          if (!ctx) {
            return;
          }

          const entidadId = this.resolverEntidadId(resultado);
          const ip = peticion.ip ?? null;
          const userAgent = peticion.headers?.['user-agent'] ?? null;

          void this.auditoria
            .registrar({
              negocioId: ctx.negocioId,
              usuarioId: ctx.usuarioId,
              usuarioEmail: ctx.correo,
              accion: metadatos.accion,
              entidad: metadatos.entidad,
              entidadId,
              descripcion: metadatos.descripcion ?? descripciónLegible(metadatos),
              ip,
              userAgent,
            })
            .catch((error: unknown) => {
              this.logger.error(
                'No se pudo escribir la bitacora: ' +
                  (error instanceof Error ? error.message : String(error)),
              );
            });
        },
      }),
    );
  }

  /** Busca el id del recurso creado o modificado en la respuesta. */
  private resolverEntidadId(resultado: unknown): number | null {
    if (resultado && typeof resultado === 'object') {
      const candidato = (resultado as Record<string, unknown>).id;
      if (typeof candidato === 'number') {
        return candidato;
      }
    }
    return null;
  }
}
