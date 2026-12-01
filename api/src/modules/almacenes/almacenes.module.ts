import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlmacenEntity } from '../../database/entities/almacen.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { UsuarioNegocioEntity } from '../../database/entities/usuario_negocio.entity';
import { AlmacenesController } from './almacenes.controller';
import { AlmacenesService } from './almacenes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AlmacenEntity,
      ExistenciaEntity,
      MovimientoDetalleEntity,
      UsuarioNegocioEntity,
    ]),
  ],
  controllers: [AlmacenesController],
  providers: [AlmacenesService],
  exports: [AlmacenesService],
})
export class AlmacenesModule {}
