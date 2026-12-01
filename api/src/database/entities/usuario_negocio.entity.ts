import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { NegocioEntity } from './negocio.entity';
import { RolEntity } from './rol.entity';
import { UsuarioEntity } from './usuario.entity';

/**
 * Vinculacion usuario-negocio (RD-04, N:M).
 * El rol se asigna por negocio: el mismo usuario puede ser administrador en uno
 * y auditor en otro (RN-04).
 */
@Entity('usuario_negocio')
export class UsuarioNegocioEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'usuario_id', type: 'int', unsigned: true })
  usuarioId: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ name: 'rol_id', type: 'int', unsigned: true })
  rolId: number;

  @Column({ name: 'fecha_vinculacion', type: 'date' })
  fechaVinculacion: string;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @ManyToOne(() => UsuarioEntity)
  @JoinColumn({ name: 'usuario_id' })
  usuario?: UsuarioEntity;

  @ManyToOne(() => NegocioEntity)
  @JoinColumn({ name: 'negocio_id' })
  negocio?: NegocioEntity;

  @ManyToOne(() => RolEntity)
  @JoinColumn({ name: 'rol_id' })
  rol?: RolEntity;
}
