import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolEntity } from '../../database/entities/rol.entity';
import { UsuarioEntity } from '../../database/entities/usuario.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';

@Module({
  imports: [TypeOrmModule.forFeature([UsuarioEntity, UsuarioNegocioEntity, RolEntity])],
  controllers: [UsuariosController],
  providers: [UsuariosService],
  exports: [UsuariosService],
})
export class UsuariosModule {}
