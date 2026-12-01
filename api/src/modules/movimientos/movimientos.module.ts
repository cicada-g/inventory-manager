import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlmacenEntity } from '../../database/entities/almacen.entity';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';
import { MovimientoDetalleEntity } from '../../database/entities/movimiento_detalle.entity';
import { MovimientoEntity } from '../../database/entities/movimiento.entity';
import { MotivoMovimientoEntity } from '../../database/entities/motivo_movimiento.entity';
import { ProductoEntity } from '../../database/entities/producto.entity';
import { ProveedorEntity } from '../../database/entities/proveedor.entity';
import { AuditModule } from '../audit/audit.module';
import { InventarioModule } from '../inventario/inventario.module';
import { NotificacionesModule } from '../notificaciones/notificaciones.module';
import { MovimientosController } from './movimientos.controller';
import { MovimientosService } from './movimientos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MovimientoEntity,
      MovimientoDetalleEntity,
      ExistenciaEntity,
      ProductoEntity,
      AlmacenEntity,
      ProveedorEntity,
      MotivoMovimientoEntity,
    ]),
    AuditModule,
    InventarioModule,
    NotificacionesModule,
  ],
  controllers: [MovimientosController],
  providers: [MovimientosService],
  exports: [MovimientosService],
})
export class MovimientosModule {}
