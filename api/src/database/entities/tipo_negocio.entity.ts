import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Catalogo de tipos de negocio (tienda, supermercado, veterinaria...). */
@Entity('tipo_negocio')
export class TipoNegocioEntity {
  @PrimaryGeneratedColumn({ type: 'tinyint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 60, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';
}
