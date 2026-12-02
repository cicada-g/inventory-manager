import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, ApiError } from '../api/cliente';

export interface NegocioResumen {
  id: number;
  nombreComercial: string;
  nit: string;
  tipo: string;
  rol: string;
}

export interface SesionUsuario {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  nombreCompleto: string;
  ultimoAcceso: string | null;
  negocioActivo: { id: number; nombre: string } | null;
  rol: string | null;
  permisos: string[];
}

interface ValorAuth {
  cargando: boolean;
  sesion: SesionUsuario | null;
  negocios: NegocioResumen[];
  entrar: (correo: string, contrasena: string, recordar: boolean) => Promise<NegocioResumen[]>;
  salir: () => Promise<void>;
  seleccionarNegocio: (negocioId: number) => Promise<void>;
  puede: (modulo: string, accion: string) => boolean;
  recargar: () => Promise<void>;
}

const ContextoAuth = createContext<ValorAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [negocios, setNegocios] = useState<NegocioResumen[]>([]);

  const recargar = useCallback(async () => {
    try {
      const respuesta = await api<SesionUsuario>('/auth/me');
      setSesion(respuesta);
      const lista = await api<{ negocios: NegocioResumen[] }>('/auth/negocios');
      setNegocios(lista.negocios);
    } catch (error) {
      // sin sesion valida: se sigue como visitante
      setSesion(null);
      setNegocios([]);
    }
  }, []);

  useEffect(() => {
    void recargar().finally(() => setCargando(false));
  }, [recargar]);

  const entrar = useCallback(
    async (correo: string, contrasena: string, recordar: boolean): Promise<NegocioResumen[]> => {
      const respuesta = await api<{
        usuario: { id: number; nombre: string; apellidos: string; correo: string };
        negocios: NegocioResumen[];
        negocioActivo: NegocioResumen | null;
        requiereSeleccionNegocio: boolean;
      }>('/auth/login', { metodo: 'POST', cuerpo: { correo, contrasena, recordar } });

      setNegocios(respuesta.negocios);
      await recargar();
      return respuesta.negocios;
    },
    [recargar],
  );

  const salir = useCallback(async () => {
    try {
      await api('/auth/logout', { metodo: 'POST' });
    } finally {
      setSesion(null);
      setNegocios([]);
    }
  }, []);

  const seleccionarNegocio = useCallback(
    async (negocioId: number): Promise<void> => {
      await api('/auth/negocio-activo', { metodo: 'POST', cuerpo: { negocioId } });
      await recargar();
    },
    [recargar],
  );

  const puede = useCallback(
    (modulo: string, accion: string): boolean => {
      if (!sesion) return false;
      return sesion.permisos.includes(modulo.toUpperCase() + ':' + accion.toUpperCase());
    },
    [sesion],
  );

  const valor = useMemo<ValorAuth>(
    () => ({ cargando, sesion, negocios, entrar, salir, seleccionarNegocio, puede, recargar }),
    [cargando, sesion, negocios, entrar, salir, seleccionarNegocio, puede, recargar],
  );

  return <ContextoAuth.Provider value={valor}>{children}</ContextoAuth.Provider>;
}

export function useAuth(): ValorAuth {
  const contexto = useContext(ContextoAuth);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return contexto;
}

export { ApiError };
