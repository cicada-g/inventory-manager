import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/cliente';
import { useToast } from '../contexto/ToastContext';
import { DatePicker } from './DatePicker';
import { FormField } from './FormField';
import type { CampoFormulario, Valores } from './catalogo';

export interface PropsFormularioCatalogo {
  ruta: string;
  titulo: string;
  campos: CampoFormulario[];
  idEdicion?: number;
  rutaListado: string;
  mensajeExito: string;
}

/**
 * Formulario generico de catalogo.
 *
 * Los errores de campo que devuelve la API (EX-08.2, EX-22.1...) se muestran
 * junto al input correspondiente, no como un mensaje generico (RNF-03).
 */
export function FormularioCatalogo({
  ruta,
  titulo,
  campos,
  idEdicion,
  rutaListado,
  mensajeExito,
}: PropsFormularioCatalogo) {
  const toast = useToast();
  const navegar = useNavigate();
  const [valores, setValores] = useState<Valores>({});
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const inicial: Valores = {};
    for (const campo of campos) {
      inicial[campo.nombre] = campo.valorInicial ?? (campo.tipo === 'checkbox' ? false : '');
    }

    if (idEdicion) {
      api<any>(ruta + '/' + idEdicion)
        .then((respuesta) => {
          const cargado: Valores = { ...inicial };
          for (const campo of campos) {
            if (respuesta[campo.nombre] !== undefined && respuesta[campo.nombre] !== null) {
              cargado[campo.nombre] = respuesta[campo.nombre];
            }
          }
          setValores(cargado);
        })
        .catch((fallo: unknown) =>
          setErrorGeneral(
            fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el registro.',
          ),
        );
    } else {
      setValores(inicial);
    }
  }, [idEdicion, ruta, campos]);

  function cambiar(nombre: string, valor: string | number | boolean): void {
    setValores((previos) => ({ ...previos, [nombre]: valor }));
    setErrores((previos) => {
      const copia = { ...previos };
      delete copia[nombre];
      return copia;
    });
  }

  async function enviar(evento: React.FormEvent): Promise<void> {
    evento.preventDefault();
    setErrorGeneral(null);
    setErrores({});

    const faltantes: Record<string, string> = {};
    for (const campo of campos) {
      if (campo.requerido && !String(valores[campo.nombre] ?? '').trim()) {
        faltantes[campo.nombre] = 'Este campo es obligatorio.';
      }
    }

    if (Object.keys(faltantes).length > 0) {
      setErrores(faltantes);
      return;
    }

    setEnviando(true);
    try {
      const cuerpo: Record<string, unknown> = {};
      for (const campo of campos) {
        const valor = valores[campo.nombre];
        cuerpo[campo.nombre] =
          campo.tipo === 'numero' ? Number(valor) : campo.tipo === 'checkbox' ? Boolean(valor) : valor;
      }

      await api(idEdicion ? ruta + '/' + idEdicion : ruta, {
        metodo: idEdicion ? 'PUT' : 'POST',
        cuerpo,
      });

      toast.exito(mensajeExito);
      navegar(rutaListado);
    } catch (fallo) {
      if (fallo instanceof ApiError) {
        const porCampo: Record<string, string> = {};
        for (const campo of fallo.campos) {
          porCampo[campo.campo] = campo.detalle;
        }
        setErrores(porCampo);
        setErrorGeneral(fallo.campos.length > 0 ? null : fallo.message);
      } else {
        setErrorGeneral('No se pudo guardar el registro.');
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>{titulo}</h1>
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
            {campos.map((campo) => (
              <div key={campo.nombre} className={campo.tipo === 'area' ? 'full' : undefined}>
                <FormField
                  etiqueta={campo.etiqueta}
                  htmlFor={campo.nombre}
                  error={errores[campo.nombre]}
                  ayuda={campo.ayuda}
                  obligatorio={campo.requerido}
                >
                  {campo.tipo === 'select' ? (
                    <select
                      id={campo.nombre}
                      name={campo.nombre}
                      value={String(valores[campo.nombre] ?? '')}
                      disabled={campo.soloLectura}
                      onChange={(evento) => cambiar(campo.nombre, evento.target.value)}
                    >
                      <option value="">Seleccione...</option>
                      {(campo.opciones ?? []).map((opcion) => (
                        <option key={opcion.valor} value={opcion.valor}>
                          {opcion.etiqueta}
                        </option>
                      ))}
                    </select>
                  ) : campo.tipo === 'area' ? (
                    <textarea
                      id={campo.nombre}
                      name={campo.nombre}
                      rows={3}
                      value={String(valores[campo.nombre] ?? '')}
                      disabled={campo.soloLectura}
                      onChange={(evento) => cambiar(campo.nombre, evento.target.value)}
                    />
                  ) : campo.tipo === 'checkbox' ? (
                    <div className="check-row">
                      <input
                        id={campo.nombre}
                        name={campo.nombre}
                        type="checkbox"
                        checked={Boolean(valores[campo.nombre])}
                        disabled={campo.soloLectura}
                        onChange={(evento) => cambiar(campo.nombre, evento.target.checked)}
                      />
                      <label htmlFor={campo.nombre}>{campo.etiqueta}</label>
                    </div>
                  ) : campo.tipo === 'fecha' ? (
                    <DatePicker
                      id={campo.nombre}
                      valor={String(valores[campo.nombre] ?? '')}
                      onChange={(valor) => cambiar(campo.nombre, valor)}
                      error={errores[campo.nombre]}
                    />
                  ) : (
                    <input
                      id={campo.nombre}
                      name={campo.nombre}
                      type={
                        campo.tipo === 'numero'
                          ? 'number'
                          : campo.tipo === 'contrasena'
                            ? 'password'
                            : campo.tipo === 'email'
                              ? 'email'
                              : 'text'
                      }
                      value={String(valores[campo.nombre] ?? '')}
                      disabled={campo.soloLectura}
                      onChange={(evento) => cambiar(campo.nombre, evento.target.value)}
                    />
                  )}
                </FormField>
              </div>
            ))}
          </div>

          <div className="form-actions">
            <button className="btn" type="submit" disabled={enviando}>
              {enviando ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              className="btn secondary"
              type="button"
              onClick={() => navegar(rutaListado)}
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
