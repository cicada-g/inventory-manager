import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Matriz de permisos por rol (RF-45). */
@Entity('rol_permiso')
export class RolPermisoEntity {
  @PrimaryColumn({ name: 'rol_id', type: 'int', unsigned: true })
  rolId: number;

  @PrimaryColumn({ name: 'permiso_id', type: 'smallint', unsigned: true })
  permisoId: number;
}
