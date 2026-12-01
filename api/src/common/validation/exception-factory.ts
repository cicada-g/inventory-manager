import { BadRequestException, ValidationError } from '@nestjs/common';
import { CodigoError } from '../codigos-error';
import { AppError, CampoError } from '../errors/app-error';

/**
 * Convierte los errores del ValidationPipe en AppError con el formato del
 * SDD 4.3, para que la interfaz web reciba que campo fallo y por que.
 */
export function validationExceptionFactory(errores: ValidationError[]): BadRequestException {
  const campos: CampoError[] = [];
  for (const error of errores) {
    campos.push(...aplanar(error));
  }
  return new AppError(
    CodigoError.VALIDACION,
    'Revise los datos ingresados.',
    400,
    campos,
  ) as unknown as BadRequestException;
}

function aplanar(error: ValidationError, ruta = ''): CampoError[] {
  const campo = ruta ? ruta + '.' + error.property : error.property;
  const resultado: CampoError[] = [];

  if (error.constraints) {
    for (const detalle of Object.values(error.constraints)) {
      resultado.push({ campo, detalle });
    }
  }

  if (error.children && error.children.length > 0) {
    for (const hijo of error.children) {
      resultado.push(...aplanar(hijo, campo));
    }
  }

  return resultado;
}
