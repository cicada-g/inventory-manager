import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CrearProveedorDto {
  @IsIn(['NIT', 'CEDULA', 'RUT', 'NIT_EXTRAJUDICIAL', 'OTRO'])
  tipoIdentificacion: 'NIT' | 'CEDULA' | 'RUT' | 'NIT_EXTRAJUDICIAL' | 'OTRO';

  @IsString()
  @MinLength(3)
  @MaxLength(32)
  numeroIdentificacion: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  razonSocial: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombreContacto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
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
  @IsString()
  @MaxLength(255)
  descripcion?: string;
}

export class ActualizarProveedorDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  razonSocial?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nombreContacto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefono?: string;

  @IsOptional()
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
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
  @IsString()
  @MaxLength(255)
  descripcion?: string;
}
