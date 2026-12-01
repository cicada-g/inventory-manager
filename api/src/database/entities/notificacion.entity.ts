import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ProductoEntity } from './producto.entity';

/**
 * Alertas de stock bajo y agotado (RF-11, RN-11).
 * Sin columna `leida`: la lectura es por usuario (AJ-05, tabla notificacion_lectura).
 */
@Entity('notificacion')
export class NotificacionEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ type: 'enum', enum: ['STOCK_BAJO', 'AGOTADO', 'TRASLADO_PENDIENTE'] })
  tipo: 'STOCK_BAJO' | 'AGOTADO' | 'TRASLADO_PENDIENTE';

  @Column({ name: 'producto_id', type: 'int', unsigned: true, nullable: true })
  productoId: number | null;

  @Column({ name: 'almacen_id', type: 'int', unsigned: true, nullable: true })
  almacenId: number | null;

  @Column({ type: 'varchar', length: 255 })
  mensaje: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  activa: number;

  @Column({ name: 'creada_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadaEn: Date;

  @ManyToOne(() => ProductoEntity)
  @JoinColumn({ name: 'producto_id' })
  producto?: ProductoEntity;
}
