import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Motivos de salida y de ajuste (RF-32, RF-34). */
@Entity('motivo_movimiento')
export class MotivoMovimientoEntity {
  @PrimaryGeneratedColumn({ type: 'smallint', unsigned: true })
  id: number;

  @Column({ type: 'enum', enum: ['SALIDA', 'AJUSTE'] })
  tipo: 'SALIDA' | 'AJUSTE';

  @Column({ type: 'varchar', length: 80 })
  nombre: string;

  @Column({ name: 'requiere_observacion', type: 'tinyint', width: 1, default: 0 })
  requiereObservacion: number;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;
}
