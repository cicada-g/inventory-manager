import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { TipoNegocioEntity } from './tipo_negocio.entity';

/**
 * Negocio: unidad de aislamiento de los datos (RNF-15, AD-07).
 * AJ-03: consecutivo_movimiento se incrementa dentro de la transaccion del
 * movimiento para numerar de forma consecutiva sin huecos (RF-35, RN-07).
 */
@Entity('negocio')
export class NegocioEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  nit: string;

  @Column({ name: 'nombre_comercial', type: 'varchar', length: 120 })
  nombreComercial: string;

  @Column({ name: 'razon_social', type: 'varchar', length: 160, nullable: true })
  razonSocial: string | null;

  @Column({ name: 'tipo_negocio_id', type: 'tinyint', unsigned: true })
  tipoNegocioId: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  correo: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  direccion: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  ciudad: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  logo: string | null;

  @Column({ name: 'consecutivo_movimiento', type: 'int', unsigned: true, default: 0 })
  consecutivoMovimiento: number;

  @Column({ name: 'alerta_stock_bajo', type: 'tinyint', width: 1, default: 1 })
  alertaStockBajo: number;

  @Column({ name: 'resumen_semanal', type: 'tinyint', width: 1, default: 1 })
  resumenSemanal: number;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  actualizadoEn: Date;

  @ManyToOne(() => TipoNegocioEntity)
  @JoinColumn({ name: 'tipo_negocio_id' })
  tipoNegocio?: TipoNegocioEntity;
}
