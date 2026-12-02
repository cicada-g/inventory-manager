import { useEffect, useState } from 'react';
import { api, ApiError } from '../../api/cliente';
import { useToast } from '../../contexto/ToastContext';
import { FormField } from '../../componentes/FormField';

export function Configuracion() {
  const toast = useToast();
  const [negocio, setNegocio] = useState<any>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<any>('/negocio')
      .then(setNegocio)
      .catch((fallo: unknown) =>
        setErrorGeneral(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar la configuracion.'),
      );
  }, []);

  function cambiar(campo: string, valor: string | boolean): void {
    setNegocio((previo: any) => ({ ...previo, [campo]: valor }));
  }

  async function guardar(evento: React.FormEvent): Promise<void> {
    evento.preventDefault();
    setErrorGeneral(null);
    setErrores({});
    setEnviando(true);
    try {
      await api('/negocio', {
        metodo: 'PUT',
        cuerpo: {
          nombreComercial: negocio.nombreComercial,
          razonSocial: negocio.razonSocial,
          descripcion: negocio.descripcion,
          telefono: negocio.telefono,
          correo: negocio.correo,
          direccion: negocio.direccion,
          ciudad: negocio.ciudad,
        },
      });
      toast.exito('Configuracion guardada correctamente.');
    } catch (fallo) {
      if (fallo instanceof ApiError) {
        const porCampo: Record<string, string> = {};
        for (const campo of fallo.campos) porCampo[campo.campo] = campo.detalle;
        setErrores(porCampo);
        setErrorGeneral(fallo.campos.length > 0 ? null : fallo.message);
      } else {
        setErrorGeneral('No se pudo guardar la configuracion.');
      }
    } finally {
      setEnviando(false);
    }
  }

  if (!negocio) {
    return (
      <div className="card">
        <p className="muted">Cargando...</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>Configuración del negocio</h1>
        <div />
      </div>

      {errorGeneral && (
        <div className="alert err" role="alert">
          {errorGeneral}
        </div>
      )}

      <div className="card">
        <h2>Datos del negocio</h2>
        <form onSubmit={guardar}>
          <div className="form-grid">
            <div>
              <FormField etiqueta="Nombre comercial" htmlFor="nombreComercial" error={errores.nombreComercial} obligatorio>
                <input id="nombreComercial" value={negocio.nombreComercial ?? ''} onChange={(e) => cambiar('nombreComercial', e.target.value)} required />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Razón social" htmlFor="razonSocial" error={errores.razonSocial}>
                <input id="razonSocial" value={negocio.razonSocial ?? ''} onChange={(e) => cambiar('razonSocial', e.target.value)} />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="NIT" htmlFor="nit" ayuda="La identificacion tributaria no se puede cambiar.">
                <input id="nit" value={negocio.nit ?? ''} readOnly />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Teléfono" htmlFor="telefono" error={errores.telefono}>
                <input id="telefono" value={negocio.telefono ?? ''} onChange={(e) => cambiar('telefono', e.target.value)} />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Correo" htmlFor="correo" error={errores.correo}>
                <input id="correo" type="email" value={negocio.correo ?? ''} onChange={(e) => cambiar('correo', e.target.value)} />
              </FormField>
            </div>
            <div>
              <FormField etiqueta="Ciudad" htmlFor="ciudad" error={errores.ciudad}>
                <input id="ciudad" value={negocio.ciudad ?? ''} onChange={(e) => cambiar('ciudad', e.target.value)} />
              </FormField>
            </div>
            <div className="full">
              <FormField etiqueta="Dirección" htmlFor="direccion" error={errores.direccion}>
                <input id="direccion" value={negocio.direccion ?? ''} onChange={(e) => cambiar('direccion', e.target.value)} />
              </FormField>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn" type="submit" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2>Preferencias</h2>
        <p className="muted">
          Las alertas de stock bajo y el resumen semanal se activan desde aqui.
        </p>
        <div className="check-row">
          <input
            id="alertaStockBajo"
            type="checkbox"
            checked={Boolean(negocio.alertaStockBajo)}
            onChange={(e) => cambiar('alertaStockBajo', e.target.checked)}
          />
          <label htmlFor="alertaStockBajo">Generar alertas de stock bajo</label>
        </div>
        <div className="check-row">
          <input
            id="resumenSemanal"
            type="checkbox"
            checked={Boolean(negocio.resumenSemanal)}
            onChange={(e) => cambiar('resumenSemanal', e.target.checked)}
          />
          <label htmlFor="resumenSemanal">Enviar resumen semanal por correo</label>
        </div>
      </div>
    </>
  );
}
