import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AlmacenEntity } from './almacen.entity';
import { MovimientoEntity } from './movimiento.entity';
import { ProductoEntity } from './producto.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';

/**
 * Linea de detalle del movimiento (RD-07).
 * `cantidad` es siempre positiva; `signo` dice si el ajuste suma o resta.
 * `cantidad_anterior` guarda la existencia previa en los ajustes.
 */
@Entity('movimiento_detalle')
export class MovimientoDetalleEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'movimiento_id', type: 'int', unsigned: true })
  movimientoId: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ name: 'producto_id', type: 'int', unsigned: true })
  productoId: number;

  @Column({ name: 'almacen_id', type: 'int', unsigned: true })
  almacenId: number;

  @Column({ name: 'almacen_destino_id', type: 'int', unsigned: true, nullable: true })
  almacenDestinoId: number | null;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ name: 'costo_unitario', type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimalTransformer })
  costoUnitario: number | null;

  @Column({ name: 'cantidad_anterior', type: 'int', nullable: true })
  cantidadAnterior: number | null;

  @Column({ type: 'tinyint', default: 1 })
  signo: number;

  @Column({ name: 'created_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @ManyToOne(() => MovimientoEntity)
  @JoinColumn({ name: 'movimiento_id' })
  movimiento?: MovimientoEntity;

  @ManyToOne(() => ProductoEntity)
  @JoinColumn({ name: 'producto_id' })
  producto?: ProductoEntity;

  @ManyToOne(() => AlmacenEntity)
  @JoinColumn({ name: 'almacen_id' })
  almacen?: AlmacenEntity;
}
