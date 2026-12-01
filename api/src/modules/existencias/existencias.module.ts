import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ExistenciasController } from './existencias.controller';
import { ExistenciasService } from './existencias.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExistenciaEntity, ProductoEntity])],
  controllers: [ExistenciasController],
  providers: [ExistenciasService],
  exports: [ExistenciasService],
})
export class ExistenciasModule {}
