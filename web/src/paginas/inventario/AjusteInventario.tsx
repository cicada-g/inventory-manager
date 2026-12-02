import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { useToast } from '../../contexto/ToastContext';
import { DatePicker } from '../../componentes/DatePicker';
import { FormField } from '../../componentes/FormField';
import { hoy } from '../../api/formato';

export function AjusteInventario() {
  const toast = useToast();
  const navegar = useNavigate();
  const [productos, setProductos] = useState<{ valor: number; etiqueta: string }[]>([]);
  const [almacenes, setAlmacenes] = useState<{ valor: number; etiqueta: string }[]>([]);
  const [motivos, setMotivos] = useState<{ valor: number; etiqueta: string }[]>([]);
  const [productoId, setProductoId] = useState('');
  const [almacenId, setAlmacenId] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [tipo, setTipo] = useState('AUMENTO');
  const [motivoId, setMotivoId] = useState('');
  const [fecha, setFecha] = useState(hoy());
  const [observaciones, setObservaciones] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<any>('/productos?size=100')
      .then((r) => setProductos(((r.productos ?? []) as any[]).map((p) => ({ valor: p.id, etiqueta: p.nombre + ' (' + p.sku + ')' }))))
      .catch(() => undefined);
    api<any>('/almacenes?size=100')
      .then((r) => setAlmacenes(((r.almacenes ?? []) as any[]).map((a) => ({ valor: a.id, etiqueta: a.nombre }))))
      .catch(() => undefined);
    api<any>('/movimientos/motivos?tipo=AJUSTE')
      .then((r) => setMotivos(((r.motivos ?? []) as any[]).map((m) => ({ valor: m.id, etiqueta: m.nombre }))))
      .catch(() => undefined);
  }, []);

  async function enviar(evento: React.FormEvent): Promise<void> {
    evento.preventDefault();
    setErrorGeneral(null);
    setErrores({});
    setEnviando(true);
    try {
      await api('/movimientos/ajustes', {
        metodo: 'POST',
        cuerpo: {
          productoId: Number(productoId),
          almacenId: Number(almacenId),
          cantidad: Number(cantidad),
          tipo,
          motivoId: Number(motivoId),
          fecha,
          observaciones,
        },
      });
      toast.exito('Ajuste registrado correctamente.');
      navegar('/inventario');
    } catch (fallo) {
      if (fallo instanceof ApiError) {
        const porCampo: Record<string, string> = {};
        for (const campo of fallo.campos) porCampo[campo.campo] = campo.detalle;
        setErrores(porCampo);
        setErrorGeneral(fallo.campos.length > 0 ? null : fallo.message);
      } else {
        setErrorGeneral('No se pudo registrar el ajuste.');
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Ajustar inventario</h1>
        <div />
      </div>

      {errorGeneral && (
        <div className="alert err" role="alert">
          {errorGeneral}
        </div>
      )}

      <div className="card">
        <form onSubmit={enviar}>
          <div className="form-grid">
            <div>
              <FormField etiqueta="Producto" htmlFor="productoId" error={errores.productoId} obligatorio>
                <select id="productoId" value={productoId} onChange={(e) => setProductoId(e.target.value)} required>
                  <option value="">Seleccione...</option>
                  {productos.map((o) => (
                    <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Almacén" htmlFor="almacenId" error={errores.almacenId} obligatorio>
                <select id="almacenId" value={almacenId} onChange={(e) => setAlmacenId(e.target.value)} required>
                  <option value="">Seleccione...</option>
                  {almacenes.map((o) => (
                    <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Tipo de ajuste" htmlFor="tipo" error={errores.tipo} obligatorio>
                <select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  <option value="AUMENTO">Aumento</option>
                  <option value="DISMINUCION">Disminución</option>
                </select>
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Cantidad" htmlFor="cantidad" error={errores.cantidad} obligatorio>
                <input id="cantidad" type="number" min={1} value={cantidad} onChange={(e) => setCantidad(e.target.value)} required />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Motivo" htmlFor="motivoId" error={errores.motivoId} obligatorio>
                <select id="motivoId" value={motivoId} onChange={(e) => setMotivoId(e.target.value)} required>
                  <option value="">Seleccione...</option>
                  {motivos.map((o) => (
                    <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Fecha" htmlFor="fecha" error={errores.fecha} ayuda="Formato AAAA-MM-DD" obligatorio>
                <DatePicker id="fecha" valor={fecha} onChange={setFecha} error={errores.fecha} requerido />
              </FormField>
            </div>
            <div className="full">
              <FormField etiqueta="Observaciones" htmlFor="observaciones" error={errores.observaciones}>
                <textarea id="observaciones" rows={3} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
              </FormField>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn" type="submit" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Aplicar ajuste'}
            </button>
            <button className="btn secondary" type="button" onClick={() => navegar('/inventario')}>Cancelar</button>
          </div>
        </form>
      </div>
    </>
  );
}
