import { IsEmail, IsString, MinLength } from 'class-validator';

export class RecuperarContrasenaDto {
  @IsEmail({}, { message: 'El correo no tiene un formato valido' })
  correo: string;
}

export class RestablecerContrasenaDto {
  @IsString()
  @MinLength(20, { message: 'El enlace no es valido' })
  token: string;

  @IsString()
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  nuevaContrasena: string;
}
