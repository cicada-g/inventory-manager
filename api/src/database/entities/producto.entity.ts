import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CategoriaEntity } from './categoria.entity';
import { ProveedorEntity } from './proveedor.entity';
import { UnidadMedidaEntity } from './unidad_medida.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';

/**
 * Producto del negocio (RF-12).
 *
 * El estado (Disponible / Stock bajo / Agotado) NO se guarda: se calcula en la
 * consulta (AD-09). Guardarlo allowe que las existencias y el estado se
 * contradigan. El calculo vive en common/domain/estado-producto.ts.
 */
@Entity('producto')
export class ProductoEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'negocio_id', type: 'int', unsigned: true })
  negocioId: number;

  @Column({ type: 'varchar', length: 140 })
  nombre: string;

  @Column({ type: 'varchar', length: 40 })
  sku: string;

  @Column({ name: 'codigo_barras', type: 'varchar', length: 40, nullable: true })
  codigoBarras: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  descripcion: string | null;

  @Column({ name: 'categoria_id', type: 'int', unsigned: true })
  categoriaId: number;

  @Column({ name: 'proveedor_id', type: 'int', unsigned: true })
  proveedorId: number;

  @Column({ name: 'unidad_medida_id', type: 'tinyint', unsigned: true })
  unidadMedidaId: number;

  @Column({ name: 'precio_compra', type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  precioCompra: number;

  @Column({ name: 'precio_venta', type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimalTransformer })
  precioVenta: number;

  @Column({ name: 'stock_minimo', type: 'int', unsigned: true, default: 0 })
  stockMinimo: number;

  @Column({ name: 'stock_maximo', type: 'int', unsigned: true, default: 0 })
  stockMaximo: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imagen: string | null;

  @Column({ type: 'enum', enum: ['ACTIVO', 'INACTIVO'], default: 'ACTIVO' })
  estado: 'ACTIVO' | 'INACTIVO';

  @Column({ name: 'creado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creadoEn: Date;

  @Column({ name: 'actualizado_en', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' })
  actualizadoEn: Date;

  @ManyToOne(() => CategoriaEntity)
  @JoinColumn({ name: 'categoria_id' })
  categoria?: CategoriaEntity;

  @ManyToOne(() => ProveedorEntity)
  @JoinColumn({ name: 'proveedor_id' })
  proveedor?: ProveedorEntity;

  @ManyToOne(() => UnidadMedidaEntity)
  @JoinColumn({ name: 'unidad_medida_id' })
  unidadMedida?: UnidadMedidaEntity;
}
