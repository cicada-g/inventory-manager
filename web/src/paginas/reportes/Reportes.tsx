import { useEffect, useState } from 'react';
import { api, descargar, ApiError } from '../../api/cliente';
import { useToast } from '../../contexto/ToastContext';
import { DataTable } from '../../componentes/DataTable';

type Reporte = 'inventario' | 'stock-bajo' | 'movimientos' | 'entradas-salidas';

const PESTANAS: { clave: Reporte; etiqueta: string }[] = [
  { clave: 'inventario', etiqueta: 'Inventario' },
  { clave: 'stock-bajo', etiqueta: 'Stock bajo' },
  { clave: 'movimientos', etiqueta: 'Movimientos' },
  { clave: 'entradas-salidas', etiqueta: 'Entradas y salidas' },
];

export function Reportes() {
  const toast = useToast();
  const [reporte, setReporte] = useState<Reporte>('inventario');
  const [datos, setDatos] = useState<any>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [descargando, setDescargando] = useState(false);

  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [tipoMovimiento, setTipoMovimiento] = useState('');

  const filtros = { fechaDesde, fechaHasta, tipoMovimiento };

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);
    api<any>('/reportes/' + reporte, { params: filtros })
      .then((respuesta) => {
        if (vigente) setDatos(respuesta);
      })
      .catch((fallo: unknown) => {
        if (vigente) {
          setDatos(null);
          setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el reporte.');
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [reporte, fechaDesde, fechaHasta, tipoMovimiento]);

  async function exportar(formato: 'pdf' | 'xlsx'): Promise<void> {
    setDescargando(true);
    try {
      const archivo = await descargar('/reportes/exportar', {
        formato,
        reporte,
        ...filtros,
      });
      const url = URL.createObjectURL(archivo.blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = archivo.nombre;
      enlace.click();
      URL.revokeObjectURL(url);
      toast.exito('Archivo generado: ' + archivo.nombre);
    } catch (fallo) {
      toast.error(fallo instanceof ApiError ? fallo.message : 'No se pudo generar el archivo.');
    } finally {
      setDescargando(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Reportes</h1>
        <div>
          <button className="btn" type="button" onClick={() => exportar('pdf')} disabled={descargando}>
            Exportar PDF
          </button>{' '}
          <button className="btn secondary" type="button" onClick={() => exportar('xlsx')} disabled={descargando}>
            Exportar Excel
          </button>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label htmlFor="desde">Desde</label>
          <input id="desde" type="text" placeholder="AAAA-MM-DD" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} />
        </div>
        <div>
          <label htmlFor="hasta">Hasta</label>
          <input id="hasta" type="text" placeholder="AAAA-MM-DD" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} />
        </div>
        <div>
          <label htmlFor="tipo">Tipo de movimiento</label>
          <select id="tipo" value={tipoMovimiento} onChange={(e) => setTipoMovimiento(e.target.value)}>
            <option value="">Todos</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SALIDA">Salida</option>
            <option value="AJUSTE">Ajuste</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="actions">
          {PESTANAS.map((pestana) => (
            <button
              key={pestana.clave}
              className={'btn small ' + (pestana.clave === reporte ? '' : 'secondary')}
              type="button"
              onClick={() => setReporte(pestana.clave)}
            >
              {pestana.etiqueta}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columnas={(datos?.columnas ?? []).map((columna: string) => ({
          clave: columna,
          titulo: columna,
        }))}
        filas={datos?.filas ?? []}
        claveFila={(_fila, indice) => String(indice)}
        cargando={cargando}
        error={error}
        vacio="No hay datos para este reporte con los filtros actuales."
      />
    </>
  );
}
