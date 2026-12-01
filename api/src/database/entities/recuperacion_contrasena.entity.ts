import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Enlace de recuperacion de contrasena (RF-03, RD-10, RN-14).
 * Se guarda el hash del token, su expiracion (30 minutos) y si ya se uso.
 */
@Entity('recuperacion_contrasena')
export class RecuperacionContrasenaEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'usuario_id', type: 'int', unsigned: true })
  usuarioId: number;

  @Column({ name: 'token_hash', type: 'char', length: 64, unique: true })
  tokenHash: string;

  @Column({ name: 'expira_en', type: 'datetime' })
  expiraEn: Date;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  usado: number;

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'usado_en', type: 'datetime', nullable: true })
  usadoEn: Date | null;
}
