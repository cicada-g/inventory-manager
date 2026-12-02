import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/cliente';
import { useToast } from '../../contexto/ToastContext';

interface ModuloPermisos {
  modulo: string;
  permisos: { clave: string; accion: string; descripcion: string | null }[];
}

export function RolPermisos() {
  const { id } = useParams();
  const toast = useToast();
  const navegar = useNavigate();
  const [modulos, setModulos] = useState<ModuloPermisos[]>([]);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<any>('/roles/catalogo-permisos')
      .then((r) => setModulos((r.modulos ?? []) as ModuloPermisos[]))
      .catch((fallo: unknown) =>
        setError(fallo instanceof ApiError ? fallo.message : 'No se pudo cargar el catalogo.'),
      );
    api<any>('/roles/' + id)
      .then((rol) => {
        setNombre(rol.nombre);
        setElegidos(new Set((rol.permisos ?? []) as string[]));
      })
      .catch(() => undefined);
  }, [id]);

  function alternar(clave: string): void {
    setElegidos((previos) => {
      const copia = new Set(previos);
      if (copia.has(clave)) {
        copia.delete(clave);
      } else {
        copia.add(clave);
      }
      return copia;
    });
  }

  async function guardar(): Promise<void> {
    setEnviando(true);
    setError(null);
    try {
      await api('/roles/' + id + '/permisos', {
        metodo: 'PUT',
        cuerpo: { permisos: Array.from(elegidos) },
      });
      toast.exito('Permisos actualizados correctamente.');
      navegar('/roles');
    } catch (fallo) {
      setError(fallo instanceof ApiError ? fallo.message : 'No se pudieron guardar los permisos.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>Permisos del rol {nombre}</h1>
        <div>
          <button className="btn" type="button" onClick={guardar} disabled={enviando}>
            {enviando ? 'Guardando...' : 'Guardar permisos'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert err" role="alert">
          {error}
        </div>
      )}

      <div className="card">
        {modulos.map((grupo) => (
          <div key={grupo.modulo} style={{ marginBottom: 16 }}>
            <h2>{grupo.modulo}</h2>
            {grupo.permisos.map((permiso) => (
              <div className="check-row" key={permiso.clave}>
                <input
                  id={permiso.clave}
                  type="checkbox"
                  checked={elegidos.has(permiso.clave)}
                  onChange={() => alternar(permiso.clave)}
                />
                <label htmlFor={permiso.clave}>
                  {permiso.accion}
                  {permiso.descripcion ? (
                    <span className="muted"> · {permiso.descripcion}</span>
                  ) : null}
                </label>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
