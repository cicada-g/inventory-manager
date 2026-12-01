import { IsIn, IsOptional } from 'class-validator';
import { FiltrosReporteDto } from './filtros-reporte.dto';

/**
 * Parametros de la exportacion.
 *
 * Un solo DTO y un solo @Query(): si se usara @Query() sin nombre junto a
 * @Query('formato'), el validador recibiria los demas parametros de la URL y
 * los rechazaria como propiedades desconocidas.
 */
export class ExportarReporteDto extends FiltrosReporteDto {
  @IsOptional()
  @IsIn(['pdf', 'xlsx'])
  formato?: 'pdf' | 'xlsx';

  @IsOptional()
  @IsIn(['inventario', 'stock-bajo', 'movimientos', 'entradas-salidas'])
  reporte?: 'inventario' | 'stock-bajo' | 'movimientos' | 'entradas-salidas';
}
