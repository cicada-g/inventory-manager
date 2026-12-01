import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class EntradaDto {
  @Type(() => Number)
  @IsInt({ message: 'El producto es obligatorio' })
  @Min(1)
  productoId: number;

  @Type(() => Number)
  @IsInt({ message: 'El almacen es obligatorio' })
  @Min(1)
  almacenId: number;

  @Type(() => Number)
  @IsInt({ message: 'El proveedor es obligatorio' })
  @Min(1)
  proveedorId: number;

  @Type(() => Number)
  @IsInt({ message: 'La cantidad debe ser un numero entero' })
  @Min(1, { message: 'La cantidad debe ser mayor que cero' })
  cantidad: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'El costo unitario debe ser un numero' })
  @Min(0, { message: 'El costo unitario no puede ser negativo' })
  costoUnitario: number;

  @IsDateString({}, { message: 'La fecha no tiene un formato valido' })
  fecha: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export class SalidaDto {
  @Type(() => Number)
  @IsInt({ message: 'El producto es obligatorio' })
  @Min(1)
  productoId: number;

  @Type(() => Number)
  @IsInt({ message: 'El almacen es obligatorio' })
  @Min(1)
  almacenId: number;

  @Type(() => Number)
  @IsInt({ message: 'La cantidad debe ser un numero entero' })
  @Min(1, { message: 'La cantidad debe ser mayor que cero' })
  cantidad: number;

  @Type(() => Number)
  @IsInt({ message: 'El motivo no es valido' })
  @Min(1)
  motivoId: number;

  @IsDateString({}, { message: 'La fecha no tiene un formato valido' })
  fecha: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export enum TipoAjuste {
  AUMENTO = 'AUMENTO',
  DISMINUCION = 'DISMINUCION',
}

export class AjusteDto {
  @Type(() => Number)
  @IsInt({ message: 'El producto es obligatorio' })
  @Min(1)
  productoId: number;

  @Type(() => Number)
  @IsInt({ message: 'El almacen es obligatorio' })
  @Min(1)
  almacenId: number;

  @Type(() => Number)
  @IsInt({ message: 'La cantidad debe ser un numero entero' })
  @Min(1, { message: 'La cantidad debe ser mayor que cero' })
  cantidad: number;

  @IsEnum(TipoAjuste, { message: 'El tipo de ajuste debe ser AUMENTO o DISMINUCION' })
  tipo: TipoAjuste;

  @Type(() => Number)
  @IsInt({ message: 'El motivo es obligatorio' })
  @Min(1)
  motivoId: number;

  @IsOptional()
  @IsDateString({}, { message: 'La fecha no tiene un formato valido' })
  fecha?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

export class AnularMovimientoDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}
