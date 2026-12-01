import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CrearRolDto {
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(60)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;
}

export class ActualizarPermisosDto {
  /** Lista de permisos con el formato MODULO:ACCION (RF-45). */
  @IsArray()
  permisos: string[];
}
