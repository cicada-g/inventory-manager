import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CrearProductoDto {
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(140)
  nombre: string;

  @IsString()
  @MinLength(1)
  @MaxLength(40)
  sku: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigoBarras?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @Type(() => Number)
  @IsInt({ message: 'La categoria es obligatoria' })
  @Min(1)
  categoriaId: number;

  @Type(() => Number)
  @IsInt({ message: 'El proveedor es obligatorio' })
  @Min(1)
  proveedorId: number;

  @Type(() => Number)
  @IsInt({ message: 'La unidad de medida es obligatoria' })
  @Min(1)
  unidadMedidaId: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'El precio de compra debe ser un numero' })
  @Min(0)
  precioCompra: number;

  @Type(() => Number)
  @IsNumber({}, { message: 'El precio de venta debe ser un numero' })
  @Min(0)
  precioVenta: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockMinimo: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockMaximo: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  imagen?: string;
}

export class ActualizarProductoDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigoBarras?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoriaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  proveedorId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  unidadMedidaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioCompra?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precioVenta?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockMinimo?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockMaximo?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  imagen?: string;
}
