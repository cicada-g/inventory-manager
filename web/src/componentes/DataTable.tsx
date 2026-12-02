import type { ReactNode } from 'react';

export interface Columna<T> {
  clave: string;
  titulo: string;
  render?: (fila: T) => ReactNode;
  ordenable?: boolean;
}

export interface PropsDataTable<T> {
  columnas: Columna<T>[];
  filas: T[];
  claveFila: (fila: T, indice: number) => string | number;
  cargando?: boolean;
  error?: string | null;
  total?: number;
  pagina?: number;
  size?: number;
  onPagina?: (pagina: number) => void;
  onOrden?: (columna: string) => void;
  orden?: string | null;
  vacio?: string;
  cabeceraExtra?: ReactNode;
}

/**
 * Tabla de datos con orden y paginacion.
 *
 * Es el componente que usan todos los listados: productos, movimientos,
 * usuarios, roles... Todos comparten la misma forma de la tabla.
 */
export function DataTable<T>({
  columnas,
  filas,
  claveFila,
  cargando,
  error,
  total,
  pagina = 1,
  size = 10,
  onPagina,
  onOrden,
  orden,
  vacio = 'No se encontraron registros.',
  cabeceraExtra,
}: PropsDataTable<T>) {
  const paginas = total !== undefined ? Math.max(1, Math.ceil(total / size)) : 1;

  if (cargando) {
    return (
      <div className="card">
        <p className="muted">Cargando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert err" role="alert">
        {error}
      </div>
    );
  }

  if (filas.length === 0) {
    return <div className="empty">{vacio}</div>;
  }

  return (
    <div className="card">
      {cabeceraExtra}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna.clave}>
                  {columna.ordenable && onOrden ? (
                    <button
                      type="button"
                      className="btn small secondary"
                      onClick={() => onOrden(columna.clave)}
                    >
                      {columna.titulo}
                      {orden === columna.clave ? ' ↓' : ''}
                    </button>
                  ) : (
                    columna.titulo
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, indice) => (
              <tr key={claveFila(fila, indice)}>
                {columnas.map((columna) => (
                  <td key={columna.clave}>
                    {columna.render ? columna.render(fila) : String((fila as never)[columna.clave] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total !== undefined && total > size && (
        <div className="pagination">
          {Array.from({ length: paginas }, (_, indice) => indice + 1).map((numero) => (
            <button
              key={numero}
              type="button"
              className={'btn small ' + (numero === pagina ? '' : 'secondary')}
              onClick={() => onPagina?.(numero)}
            >
              {numero}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
