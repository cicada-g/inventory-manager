import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Proveedor del negocio (RF-22).
 * Regla RN-08: un proveedor con productos activos no se puede desactivar.
 */
@Entity('proveedor')
export class ProveedorEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({
    name: 'tipo_identificacion',
    type: 'enum',
    enum: ['NIT', 'CEDULA', 'RUT', 'NIT_EXTRAJUDICIAL', 'OTRO'],
    default: 'NIT',
  })
  tipoIdentificacion: 'NIT' | 'CEDULA' | 'RUT' | 'NIT_EXTRAJUDICIAL' | 'OTRO';

  @Column({ name: 'numero_identificacion', type: 'varchar', length: 32 })
  numeroIdentificacion: string;

  @Column({ name: 'razon_social', type: 'varchar', length: 160 })
  razonSocial: string;

  @Column({ name: 'nombre_contacto', type: 'varchar', length: 120, nullable: true })
  nombreContacto: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  correo: string | null;

  @Column({ type: 'varchar', length: 160, nullable: true })
  direccion: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  ciudad: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  actualizadoEn: Date;
}
