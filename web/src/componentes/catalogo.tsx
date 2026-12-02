import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/cliente';
import { useToast } from '../contexto/ToastContext';
import { useListado } from '../hooks/useListado';
import { DataTable } from './DataTable';
import type { Columna } from './DataTable';
import { Modal } from './Modal';

export interface OpcionCampo {
  valor: string | number;
  etiqueta: string;
}

export interface CampoFormulario {
  nombre: string;
  etiqueta: string;
  tipo: 'texto' | 'numero' | 'area' | 'select' | 'fecha' | 'contrasena' | 'email' | 'checkbox';
  opciones?: OpcionCampo[];
  requerido?: boolean;
  ayuda?: string;
  valorInicial?: string | number | boolean;
  soloLectura?: boolean;
}

export type Valores = Record<string, string | number | boolean>;

export interface PropsListadoCatalogo<T> {
  ruta: string;
  titulo: string;
  columnas: Columna<T>[];
  claveFila: (fila: T) => string | number;
  rutaCrear: string;
  rutaDetalle?: (fila: T) => string;
  rutaEditar?: (fila: T) => string;
  etiquetaEstado: (fila: T) => string;
  filtrosExtra?: { nombre: string; etiqueta: string; opciones: OpcionCampo[] }[];
  placeholderBusqueda?: string;
}

/**
 * Listado generico de catalogo (categorias, proveedores, almacenes...).
 *
 * Todos esos modulos comparten la misma forma: buscador, filtro de estado,
 * tabla, y las acciones de ver, editar y desactivar. Se resuelven con un
 * solo componente en vez de repetirlo en cada pantalla.
 */
export function ListadoCatalogo<T>({
  ruta,
  titulo,
  columnas,
  claveFila,
  rutaCrear,
  rutaDetalle,
  rutaEditar,
  etiquetaEstado,
  filtrosExtra = [],
  placeholderBusqueda = 'Buscar...',
}: PropsListadoCatalogo<T>) {
  const toast = useToast();
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [porDesactivar, setPorDesactivar] = useState<T | null>(null);

  const { filas, total, cargando, error, pagina, setPagina, setFiltros, recargar } = useListado<T>(
    ruta,
    { busqueda, estado },
  );

  async function desactivar(): Promise<void> {
    if (!porDesactivar) return;
    try {
      await api('/' + ruta.replace(/^\//, '') + '/' + claveFila(porDesactivar) + '/estado', {
        metodo: 'PATCH',
        cuerpo: { estado: 'INACTIVO' },
      });
      toast.exito('Registro desactivado.');
      setPorDesactivar(null);
      recargar();
    } catch (fallo) {
      toast.error(fallo instanceof ApiError ? fallo.message : 'No se pudo desactivar.');
    }
  }

  const columnasAccion: Columna<T> = {
    clave: '__acciones',
    titulo: 'Acciones',
    render: (fila) => (
      <span className="actions">
        {rutaDetalle && (
          <Link className="btn small secondary" to={rutaDetalle(fila)}>
            Ver
          </Link>
        )}{' '}
        {rutaEditar && (
          <Link className="btn small secondary" to={rutaEditar(fila)}>
            Editar
          </Link>
        )}{' '}
        {etiquetaEstado(fila) === 'ACTIVO' && (
          <button
            className="btn small danger"
            type="button"
            onClick={() => setPorDesactivar(fila)}
          >
            Desactivar
          </button>
        )}
      </span>
    ),
  };

  return (
    <>
      <div className="page-head">
        <h1>{titulo}</h1>
        <div>
          <Link className="btn" to={rutaCrear}>
            + Registrar
          </Link>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="busqueda">Buscar</label>
          <input
            id="busqueda"
            type="search"
            placeholder={placeholderBusqueda}
            value={busqueda}
            onChange={(evento) => {
              setBusqueda(evento.target.value);
              setFiltros({ busqueda: evento.target.value, estado });
            }}
          />
        </div>
        <div>
          <label htmlFor="estado">Estado</label>
          <select
            id="estado"
            value={estado}
            onChange={(evento) => {
              setEstado(evento.target.value);
              setFiltros({ busqueda, estado: evento.target.value });
            }}
          >
            <option value="">Todos</option>
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>
        {filtrosExtra.map((filtro) => (
          <div key={filtro.nombre}>
            <label htmlFor={filtro.nombre}>{filtro.etiqueta}</label>
            <select
              id={filtro.nombre}
              defaultValue=""
              onChange={(evento) =>
                setFiltros({ busqueda, estado, [filtro.nombre]: evento.target.value })
              }
            >
              <option value="">Todos</option>
              {filtro.opciones.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <DataTable
        columnas={[...columnas, columnasAccion]}
        filas={filas}
        claveFila={claveFila}
        cargando={cargando}
        error={error}
        total={total}
        pagina={pagina}
        onPagina={setPagina}
      />

      <Modal
        abierto={porDesactivar !== null}
        titulo="¿Desactivar registro?"
        onCerrar={() => setPorDesactivar(null)}
        confirmar={desactivar}
        textoConfirmar="Desactivar"
        peligro
      >
        <p className="muted">
          El registro no se borra: queda inactivo y se puede reactivar luego.
        </p>
      </Modal>
    </>
  );
}
