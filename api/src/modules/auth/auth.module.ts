import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NegocioEntity } from '../../database/entities/negocio.entity';
import { RecuperacionContrasenaEntity } from '../../database/entities/recuperacion_contrasena.entity';
import { RolEntity } from '../../database/entities/rol.entity';
import { SesionEntity } from '../../database/entities/sesion.entity';
import { UsuarioEntity } from '../../database/entities/usuario.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { RateLimitService } from '../../common/rate-limit/rate-limit.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { PermissionsService } from './permissions.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UsuarioEntity,
      UsuarioNegocioEntity,
      NegocioEntity,
      RolEntity,
      SesionEntity,
      RecuperacionContrasenaEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, SessionsService, PermissionsService, MailService, RateLimitService],
  exports: [AuthService, SessionsService, PermissionsService],
})
export class AuthModule {}
