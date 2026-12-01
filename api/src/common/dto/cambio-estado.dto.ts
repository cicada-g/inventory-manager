import { IsIn } from 'class-validator';

/** Cambio de estado de un registro: se desactiva o se reactiva (RN-05). */
export class CambioEstadoDto {
  @IsIn(['ACTIVO', 'INACTIVO'], { message: 'El estado debe ser ACTIVO o INACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';
}
