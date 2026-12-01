import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

export class FiltrosMovimientosDto extends PaginacionDto {
  @IsOptional()
  @IsIn(['ENTRADA', 'SALIDA', 'AJUSTE', 'TRASLADO'])
  tipo?: 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'TRASLADO';

  @IsOptional()
  @IsDateString()
  fechaDesde?: string;

  @IsOptional()
  @IsDateString()
  fechaHasta?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  almacenId?: number;
}
