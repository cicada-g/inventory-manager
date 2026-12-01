import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AlmacenEntity } from './almacen.entity';
import { ProductoEntity } from './producto.entity';

/**
 * Existencias por producto y almacen (RD-06).
 * La base impide la cantidad negativa con un CHECK; la validacion previa en el
 * servicio evita siquiera intentarlo (RN-07, RNF-16).
 */
@Entity('existencia')
export class ExistenciaEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ name: 'producto_id', type: 'int', unsigned: true })
  productoId: number;

  @Column({ name: 'almacen_id', type: 'int', unsigned: true })
  almacenId: number;

  @Column({ name: 'cantidad_actual', type: 'int', default: 0 })
  cantidadActual: number;

  @Column({ name: 'fecha_actualizacion', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  fechaActualizacion: Date;

  @ManyToOne(() => ProductoEntity)
  @JoinColumn({ name: 'producto_id' })
  producto?: ProductoEntity;

  @ManyToOne(() => AlmacenEntity)
  @JoinColumn({ name: 'almacen_id' })
  almacen?: AlmacenEntity;
}
