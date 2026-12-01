import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

export class FiltrosExistenciasDto extends PaginacionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoriaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  almacenId?: number;

  @IsOptional()
  @IsIn(['DISPONIBLE', 'STOCK_BAJO', 'AGOTADO'])
  estado?: string;
}
