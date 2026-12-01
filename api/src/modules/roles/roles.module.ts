import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermisoEntity } from '../../database/entities/permiso.entity';
import { RolEntity } from '../../database/entities/rol.entity';
import { RolPermisoEntity } from '../../database/entities/rol_permiso.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { AuthModule } from '../auth/auth.module';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RolEntity, RolPermisoEntity, PermisoEntity, UsuarioNegocioEntity]),
    AuthModule,
  ],
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
