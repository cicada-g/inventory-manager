import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { CodigoError } from '../codigos-error';
import { AppError, CampoError } from '../errors/app-error';

/**
 * Filtro global: toda respuesta de error sale con el mismo formato
 * { codigo, mensaje, campos } (SDD 4.3, T-02).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(excepcion: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const respuesta = ctx.getResponse<Response>();
    const peticion = ctx.getRequest();

    if (excepcion instanceof AppError) {
      respuesta.status(excepcion.getStatus()).json(excepcion.getResponse());
      return;
    }

    if (excepcion instanceof HttpException) {
      const estado = excepcion.getStatus();
      const cuerpo = excepcion.getResponse();
      const mensaje =
        typeof cuerpo === 'string'
          ? cuerpo
          : ((cuerpo as Record<string, unknown>)?.message as string) ?? excepcion.message;
      respuesta
        .status(estado)
        .json({ codigo: codigoPorEstado(estado), mensaje, campos: [] });
      return;
    }

    if (excepcion instanceof QueryFailedError) {
      const errno = (excepcion as QueryFailedError & { errno?: number }).errno;
      if (errno === 1062 || errno === 1452) {
        respuesta.status(HttpStatus.CONFLICT).json({
          codigo: CodigoError.CONFLICTO,
          mensaje: 'El registro ya existe o esta en uso por otro registro.',
          campos: [],
        });
        return;
      }
    }

    this.logger.error(
      'Error no controlado: ' + (excepcion instanceof Error ? excepcion.message : String(excepcion)),
      excepcion instanceof Error ? excepcion.stack : undefined,
    );
    respuesta.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      codigo: CodigoError.ERROR_INTERNO,
      mensaje: 'Ocurrio un error inesperado. Intente de nuevo.',
      campos: [],
    });
  }
}

function codigoPorEstado(estado: number): CodigoError {
  switch (estado) {
    case 400: return CodigoError.VALIDACION;
    case 401: return CodigoError.SESION_INVALIDA;
    case 403: return CodigoError.SIN_PERMISOS;
    case 404: return CodigoError.NO_ENCONTRADO;
    case 409: return CodigoError.CONFLICTO;
    case 422: return CodigoError.REGLA_NEGOCIO;
    case 423: return CodigoError.CUENTA_BLOQUEADA;
    case 429: return CodigoError.DEMASIADAS_SOLICITUDES;
    default: return CodigoError.ERROR_INTERNO;
  }
}
