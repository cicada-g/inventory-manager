import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Bitacora de auditoria (RF-55, RNF-19).
 * Solo se inserta: nunca se edita ni se borra desde la aplicacion.
 * usuario_email se conserva aunque el usuario se desactive, para que la traza
 * no se pierda.
 */
@Entity('bitacora_actividad')
export class BitacoraActividadEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true, nullable: true })
  negocioId: number | null;

  @Column({ name: 'usuario_id', type: 'int', unsigned: true, nullable: true })
  usuarioId: number | null;

  @Column({ name: 'usuario_email', type: 'varchar', length: 120, nullable: true })
  usuarioEmail: string | null;

  @Column({ type: 'varchar', length: 40 })
  accion: string;

  @Column({ type: 'varchar', length: 40 })
  entidad: string;

  @Column({ name: 'entidad_id', type: 'int', unsigned: true, nullable: true })
  entidadId: number | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  descripcion: string | null;

  @Column({ name: 'datos_antes', type: 'json', nullable: true })
  datosAntes: Record<string, unknown> | null;

  @Column({ name: 'datos_despues', type: 'json', nullable: true })
  datosDespues: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;

  @Column({ name: 'creada_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadaEn: Date;
}
