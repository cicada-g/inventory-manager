import { HttpException } from '@nestjs/common';
import { CodigoError } from '../codigos-error';

export interface CampoError {
  campo: string;
  detalle: string;
}

/**
 * Error de la aplicacion con el formato unico del SDD 4.3:
 * { codigo, mensaje, campos: [{ campo, detalle }] }
 */
export class AppError extends HttpException {
  readonly codigo: CodigoError;
  readonly campos: CampoError[];

  constructor(
    codigo: CodigoError,
    mensaje: string,
    status: number,
    campos: CampoError[] = [],
  ) {
    super({ codigo, mensaje, campos }, status);
    this.codigo = codigo;
    this.campos = campos;
  }
}
