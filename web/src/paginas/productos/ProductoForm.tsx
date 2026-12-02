import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../api/cliente';
import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';

export function ProductoForm() {
  const { id } = useParams();
  const [categorias, setCategorias] = useState<{ valor: number; etiqueta: string }[]>([]);
  const [proveedores, setProveedores] = useState<{ valor: number; etiqueta: string }[]>([]);
  const [unidades, setUnidades] = useState<{ valor: number; etiqueta: string }[]>([]);

  useEffect(() => {
    api<any>('/categorias?size=100')
      .then((r) => setCategorias(((r.categorias ?? []) as any[]).map((c) => ({ valor: c.id, etiqueta: c.nombre }))))
      .catch(() => undefined);
    api<any>('/proveedores?size=100')
      .then((r) => setProveedores(((r.proveedores ?? []) as any[]).map((p) => ({ valor: p.id, etiqueta: p.razonSocial }))))
      .catch(() => undefined);
    api<any>('/almacenes?size=100')
      .then(() => undefined)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    // las unidades de medida son un catalogo global: se leen del backend
    api<any>('/productos/unidades')
      .then((r) => setUnidades(((r.unidades ?? []) as any[]).map((u) => ({ valor: u.id, etiqueta: u.nombre }))))
      .catch(() => undefined);
  }, []);

  const campos: CampoFormulario[] = [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
    {
      nombre: 'sku',
      etiqueta: 'SKU',
      tipo: 'texto',
      requerido: true,
      ayuda: 'Codigo unico dentro del negocio.',
    },
    { nombre: 'codigoBarras', etiqueta: 'Código de barras', tipo: 'texto' },
    { nombre: 'categoriaId', etiqueta: 'Categoría', tipo: 'select', opciones: categorias, requerido: true },
    { nombre: 'proveedorId', etiqueta: 'Proveedor', tipo: 'select', opciones: proveedores, requerido: true },
    { nombre: 'unidadMedidaId', etiqueta: 'Unidad de medida', tipo: 'select', opciones: unidades, requerido: true },
    { nombre: 'precioCompra', etiqueta: 'Precio de compra', tipo: 'numero', requerido: true },
    {
      nombre: 'precioVenta',
      etiqueta: 'Precio de venta',
      tipo: 'numero',
      requerido: true,
      ayuda: 'No puede ser menor que el precio de compra.',
    },
    { nombre: 'stockMinimo', etiqueta: 'Stock mínimo', tipo: 'numero', requerido: true },
    {
      nombre: 'stockMaximo',
      etiqueta: 'Stock máximo',
      tipo: 'numero',
      requerido: true,
      ayuda: 'No puede ser menor que el stock minimo.',
    },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
  ];

  return (
    <FormularioCatalogo
      ruta="/productos"
      titulo={id ? 'Editar producto' : 'Registrar producto'}
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/productos"
      mensajeExito="Producto guardado correctamente."
    />
  );
}
