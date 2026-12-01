import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Catalogo de unidades de medida. Regla RN-12: no cambia si el producto ya tiene movimientos. */
@Entity('unidad_medida')
export class UnidadMedidaEntity {
  @PrimaryGeneratedColumn({ type: 'tinyint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 60, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 10 })
  abreviatura: string;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;
}
