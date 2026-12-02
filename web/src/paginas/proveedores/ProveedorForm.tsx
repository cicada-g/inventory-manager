import { FormularioCatalogo } from '../../componentes/FormularioCatalogo';
import type { CampoFormulario } from '../../componentes/catalogo';
import { useParams } from 'react-router-dom';

export function ProveedorForm() {
  const { id } = useParams();

  const campos: CampoFormulario[] = [
    {
      nombre: 'tipoIdentificacion',
      etiqueta: 'Tipo de identificación',
      tipo: 'select',
      requerido: true,
      opciones: [
        { valor: 'NIT', etiqueta: 'NIT' },
        { valor: 'CEDULA', etiqueta: 'Cédula' },
        { valor: 'RUT', etiqueta: 'RUT' },
        { valor: 'NIT_EXTRAJUDICIAL', etiqueta: 'NIT extrajudicial' },
        { valor: 'OTRO', etiqueta: 'Otro' },
      ],
      valorInicial: 'NIT',
    },
    {
      nombre: 'numeroIdentificacion',
      etiqueta: 'Número de identificación',
      tipo: 'texto',
      requerido: true,
    },
    { nombre: 'razonSocial', etiqueta: 'Razón social', tipo: 'texto', requerido: true },
    { nombre: 'nombreContacto', etiqueta: 'Persona de contacto', tipo: 'texto' },
    { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'texto' },
    { nombre: 'correo', etiqueta: 'Correo', tipo: 'email' },
    { nombre: 'direccion', etiqueta: 'Dirección', tipo: 'texto' },
    { nombre: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto' },
    { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'area' },
  ];

  return (
    <FormularioCatalogo
      ruta="/proveedores"
      titulo={id ? 'Editar proveedor' : 'Registrar proveedor'}
      campos={campos}
      idEdicion={id ? Number(id) : undefined}
      rutaListado="/proveedores"
      mensajeExito="Proveedor guardado correctamente."
    />
  );
}
