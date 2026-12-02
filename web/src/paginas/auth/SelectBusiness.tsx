import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexto/AuthContext';
import { useToast } from '../../contexto/ToastContext';

export function SelectBusiness() {
  const { negocios, seleccionarNegocio, salir } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();

  async function elegir(negocioId: number): Promise<void> {
    try {
      await seleccionarNegocio(negocioId);
      navegar('/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cambiar de negocio.');
    }
  }

  return (
    <div className="auth wide">
      <div className="card">
        <div className="logo">📦 Inventory Manager</div>
        <h1>Selecciona un negocio</h1>
        <p className="muted" style={{ textAlign: 'center' }}>
          Tienes acceso a {negocios.length} negocio(s). Cada uno tiene su propio rol.
        </p>

        <div className="grid grid-2" style={{ marginTop: 16 }}>
          {negocios.map((negocio) => (
            <div key={negocio.id} className="card biz-card">
              <div className="icon">🏪</div>
              <h2>{negocio.nombreComercial}</h2>
              <p className="muted">
                NIT {negocio.nit} · {negocio.tipo}
              </p>
              <p>
                <span className="badge info">{negocio.rol}</span>
              </p>
              <button
                className="btn"
                type="button"
                onClick={() => elegir(negocio.id)}
              >
                Entrar
              </button>
            </div>
          ))}
        </div>

        {negocios.length === 0 && (
          <div className="alert err" style={{ marginTop: 12 }}>
            No tienes ningun negocio asignado. Contacta al administrador.
          </div>
        )}

        <div className="form-actions" style={{ justifyContent: 'center' }}>
          <button
            className="btn secondary"
            type="button"
            onClick={() => {
              void salir().then(() => navegar('/login'));
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
