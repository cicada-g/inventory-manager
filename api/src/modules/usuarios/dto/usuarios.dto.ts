import { Type } from 'class-transformer';
import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CrearUsuarioDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nombre: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  apellidos: string;

  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  correo: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsString()
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  contrasena: string;

  @Type(() => Number)
  @IsInt({ message: 'El rol es obligatorio' })
  @Min(1)
  rolId: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class ActualizarUsuarioDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  apellidos?: string;

  @IsOptional()
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  correo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  contrasena?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rolId?: number;
}
