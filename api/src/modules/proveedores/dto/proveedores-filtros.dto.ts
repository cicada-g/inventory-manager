import { IsIn, IsOptional, IsString } from 'class-validator';
import { PaginacionDto } from '../../../common/dto/paginacion.dto';

export class FiltrosProveedoresDto extends PaginacionDto {
  @IsOptional()
  @IsString()
  busqueda?: string;

  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'])
  estado?: string;
  @IsOptional()
  @IsString()
  ciudad?: string;

}
