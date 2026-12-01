import { IsInt, IsOptional, IsString, Length, MaxLength } from 'class-validator';

/** Datos editables del negocio (RF-52). */
export class ActualizarNegocioDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombreComercial?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  razonSocial?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  correo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  direccion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ciudad?: string;

  @IsOptional()
  @IsInt()
  tipoNegocioId?: number;
}
