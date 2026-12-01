import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class SeleccionarNegocioDto {
  @Type(() => Number)
  @IsInt({ message: 'El negocio debe ser un numero valido' })
  @Min(1, { message: 'El negocio es obligatorio' })
  negocioId: number;
}
