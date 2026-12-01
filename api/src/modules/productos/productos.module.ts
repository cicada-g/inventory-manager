import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CategoriaEntity } from '../../database/entities/categoria.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ProveedorEntity } from '../../database/entities/proveedor.entity';
import { UnidadMedidaEntity } from '../../database/entities/unidad_medida.entity';
import { ProductosController } from './productos.controller';
import { ProductosService } from './productos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductoEntity,
      CategoriaEntity,
      ProveedorEntity,
      UnidadMedidaEntity,
      ExistenciaEntity,
      MovimientoDetalleEntity,
    ]),
  ],
  controllers: [ProductosController],
  providers: [ProductosService],
  exports: [ProductosService],
})
export class ProductosModule {}
