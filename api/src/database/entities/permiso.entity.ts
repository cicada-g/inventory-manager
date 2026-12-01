import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Permiso (modulo, accion). Los permisos especificos de RF-45 (entradas,
 * salidas, ajustes, exportar, configurar) son modulos propios, no pares sueltos.
 */
@Entity('permiso')
export class PermisoEntity {
  @PrimaryGeneratedColumn({ type: 'smallint', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 40 })
  modulo: string;

  @Column({ type: 'varchar', length: 40 })
  accion: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  descripcion: string | null;

  /** Clave canonica usada en los decoradores de permisos: MODULO:ACCION. */
  get clave(): string {
    return this.modulo + ':' + this.accion;
  }
}
