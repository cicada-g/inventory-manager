import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * Sesion en servidor (AJ-02, AD-06).
 * La clave primaria es el hash SHA-256 del token: si alguien lee la base, no
 * puede suplantar a nadie. La cookie lleva el token en claro.
 *
 * RNF-13: la ventana de expiracion es deslizante. Cada peticion valida renueva
 * ultima_actividad y expira_en (30 minutos, o 7 dias con Recordar sesion).
 */
@Entity('sesion')
export class SesionEntity {
  @PrimaryColumn({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash: string;

  @Column({ name: 'usuario_id', type: 'int', unsigned: true })
  usuarioId: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true, nullable: true })
  negocioId: number | null;

  @Column({ name: 'creada_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadaEn: Date;

  @Column({ name: 'ultima_actividad', type: 'datetime' })
  ultimaActividad: Date;

  @Column({ name: 'expira_en', type: 'datetime' })
  expiraEn: Date;

  @Column({ type: 'tinyint', width: 1, default: 0 })
  recordar: number;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip: string | null;

  @Column({ name: 'user_agent', type: 'varchar', length: 255, nullable: true })
  userAgent: string | null;
}
