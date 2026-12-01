import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { NegocioEntity } from './negocio.entity';

/**
 * Rol. Los roles predeterminados tienen negocio_id NULL y estan disponibles en
 * todos los negocios (RF-43); cada negocio puede crear roles propios.
 */
@Entity('rol')
export class RolEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true, nullable: true })
  negocioId: number | null;

  @Column({ type: 'varchar', length: 60 })
  nombre: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ name: 'es_predeterminado', type: 'tinyint', width: 1, default: 0 })
  esPredeterminado: number;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  actualizadoEn: Date;

  @ManyToOne(() => NegocioEntity)
  @JoinColumn({ name: 'negocio_id' })
  negocio?: NegocioEntity;
}
