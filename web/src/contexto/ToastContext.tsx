import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type TipoToast = 'ok' | 'err' | 'info';

interface Toast {
  id: number;
  mensaje: string;
  tipo: TipoToast;
}

interface ValorToast {
  mostrar: (mensaje: string, tipo?: TipoToast) => void;
  error: (mensaje: string) => void;
  exito: (mensaje: string) => void;
}

const ContextoToast = createContext<ValorToast | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const mostrar = useCallback((mensaje: string, tipo: TipoToast = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((previos) => [...previos, { id, mensaje, tipo }]);
    window.setTimeout(() => {
      setToasts((previos) => previos.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const valor = useMemo<ValorToast>(
    () => ({
      mostrar,
      error: (mensaje: string) => mostrar(mensaje, 'err'),
      exito: (mensaje: string) => mostrar(mensaje, 'ok'),
    }),
    [mostrar],
  );

  return (
    <ContextoToast.Provider value={valor}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          right: 16,
          bottom: 16,
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={'alert ' + (toast.tipo === 'err' ? 'err' : toast.tipo === 'ok' ? 'ok' : '')}
            style={{ marginBottom: 0, boxShadow: 'var(--shadow)', background: '#fff' }}
          >
            {toast.mensaje}
          </div>
        ))}
      </div>
    </ContextoToast.Provider>
  );
}

export function useToast(): ValorToast {
  const contexto = useContext(ContextoToast);
  if (!contexto) {
    throw new Error('useToast debe usarse dentro de ToastProvider');
  }
  return contexto;
}
