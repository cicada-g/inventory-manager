import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { NotificacionEntity } from './notificacion.entity';
import { UsuarioEntity } from './usuario.entity';

/**
 * Lectura de la notificacion por usuario (AJ-05).
 * Antes la lectura era una casilla unica para todo el negocio: si alguien leia
 * la alerta, desaparecia para los demas.
 */
@Entity('notificacion_lectura')
export class NotificacionLecturaEntity {
  @PrimaryColumn({ name: 'notificacion_id', type: 'int', unsigned: true })
  notificacionId: number;

  @PrimaryColumn({ name: 'usuario_id', type: 'int', unsigned: true })
  usuarioId: number;

  @Column({ name: 'leida_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  leidaEn: Date;

  @ManyToOne(() => NotificacionEntity)
  @JoinColumn({ name: 'notificacion_id' })
  notificacion?: NotificacionEntity;

  @ManyToOne(() => UsuarioEntity)
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;
}
