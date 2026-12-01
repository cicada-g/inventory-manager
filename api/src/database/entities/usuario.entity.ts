import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Usuario (RD-03). La contrasena nunca sale de aqui: solo se guarda el hash.
 * AJ-01: intentos_fallidos y bloqueado_hasta implementan el bloqueo de cuenta
 * de RNF-13 (5 intentos, 15 minutos).
 */
@Entity('usuario')
export class UsuarioEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 80 })
  nombre: string;

  @Column({ type: 'varchar', length: 80 })
  apellidos: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  correo: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ name: 'hash_contrasena', type: 'varchar', length: 255 })
  hashContrasena: string;

  @Column({ name: 'intentos_fallidos', type: 'smallint', unsigned: true, default: 0 })
  intentosFallidos: number;

  @Column({ name: 'bloqueado_hasta', type: 'datetime', nullable: true })
  bloqueadoHasta: Date | null;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'ultimo_acceso', type: 'datetime', nullable: true })
  ultimoAcceso: Date | null;

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({
    name: 'actualizado_en',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  actualizadoEn: Date;
}
