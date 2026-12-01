import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ProveedorEntity } from './proveedor.entity';
import { UsuarioEntity } from './usuario.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';

/**
 * Encabezado de movimiento (RN-06: inmutable; solo se anula).
 * El numero es consecutivo por negocio (RF-35, RN-07).
 */
@Entity('movimiento')
export class MovimientoEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ type: 'varchar', length: 16 })
  numero: string;

  @Column({ type: 'enum', enum: ['ENTRADA', 'SALIDA', 'AJUSTE', 'TRASLADO'] })
  tipo: 'ENTRADA' | 'SALIDA' | 'AJUSTE' | 'TRASLADO';

  @Column({ type: 'enum', enum: ['COMPLETADO', 'ANULADO'], default: 'COMPLETADO' })
  estado: 'COMPLETADO' | 'ANULADO';

  @Column({ type: 'date' })
  fecha: string;

  @Column({ name: 'proveedor_id', type: 'int', unsigned: true, nullable: true })
  proveedorId: number | null;

  @Column({ name: 'usuario_id', type: 'int', unsigned: true })
  usuarioId: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  observaciones: string | null;

  @Column({ name: 'costo_total', type: 'decimal', precision: 14, scale: 2, default: 0, transformer: decimalTransformer })
  costoTotal: number;

  @Column({ name: 'movimiento_anulado_id', type: 'int', unsigned: true, nullable: true })
  movimientoAnuladoId: number | null;

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'anulado_en', type: 'datetime', nullable: true })
  anuladoEn: Date | null;

  @ManyToOne(() => ProveedorEntity)
  @JoinColumn({ name: 'proveedor_id' })
  proveedor?: ProveedorEntity;

  @ManyToOne(() => UsuarioEntity)
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;
}
