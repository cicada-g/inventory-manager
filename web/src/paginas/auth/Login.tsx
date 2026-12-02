import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexto/AuthContext';
import { useToast } from '../../contexto/ToastContext';
import { ApiError } from '../../api/cliente';
import { FormField } from '../../componentes/FormField';

export function Login() {
  const { entrar } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [recordar, setRecordar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: React.FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const negocios = await entrar(correo, contrasena, recordar);
      toast.exito('Sesion iniciada correctamente.');
      navegar(negocios.length > 1 ? '/negocios' : '/dashboard');
    } catch (fallo) {
      setError(
        fallo instanceof ApiError
          ? fallo.message
          : 'No se pudo iniciar sesion.',
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="auth">
      <div className="card">
        <div className="logo">📦 Inventory Manager</div>
        <h1>Gestión de inventarios multiempresa</h1>
        <p className="muted" style={{ textAlign: 'center' }}>
          Ingresa con tu correo y contraseña.
        </p>

        {error && (
          <div className="alert err" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={enviar}>
          <div className="form-grid">
            <div className="full">
              <FormField etiqueta="Correo electrónico" htmlFor="correo" obligatorio>
                <input
                  id="correo"
                  name="correo"
                  type="email"
                  autoComplete="username"
                  value={correo}
                  onChange={(evento) => setCorreo(evento.target.value)}
                  required
                />
              </FormField>
            </div>
            <div className="full">
              <FormField etiqueta="Contraseña" htmlFor="contrasena" obligatorio>
                <input
                  id="contrasena"
                  name="contrasena"
                  type="password"
                  autoComplete="current-password"
                  value={contrasena}
                  onChange={(evento) => setContrasena(evento.target.value)}
                  required
                />
              </FormField>
            </div>
          </div>

          <div className="check-row">
            <input
              id="recordar"
              type="checkbox"
              checked={recordar}
              onChange={(evento) => setRecordar(evento.target.checked)}
            />
            <label htmlFor="recordar">Recordar sesión (7 días)</label>
          </div>

          <div className="form-actions">
            <button className="btn" type="submit" disabled={enviando}>
              {enviando ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
