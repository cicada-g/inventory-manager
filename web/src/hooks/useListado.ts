import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/cliente';

export interface EstadoListado<T> {
  filas: T[];
  total: number;
  cargando: boolean;
  error: string | null;
  pagina: number;
  size: number;
  filtros: Record<string, string | number | undefined>;
  setFiltros: (filtros: Record<string, string | number | undefined>) => void;
  setPagina: (pagina: number) => void;
  recargar: () => void;
}

/**
 * Carga de listados con filtros y paginacion.
 *
 * Centraliza los cuatro estados que toda pantalla debe manejar: cargando,
 * con datos, vacia (total = 0) y con error.
 */
export function useListado<T>(
  ruta: string,
  filtrosIniciales: Record<string, string | number | undefined> = {},
  size = 10,
): EstadoListado<T> {
  const [filas, setFilas] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagina, setPagina] = useState(1);
  const [filtros, setFiltrosInterno] = useState(filtrosIniciales);
  const [disparo, setDisparo] = useState(0);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);

    api<any>(ruta, {
      params: { ...filtros, page: pagina, size },
    })
      .then((respuesta) => {
        if (!vigente) return;
        const lista = Array.isArray(respuesta)
          ? respuesta
          : (respuesta?.productos ??
            respuesta?.categorias ??
            respuesta?.proveedores ??
            respuesta?.almacenes ??
            respuesta?.existencias ??
            respuesta?.usuarios ??
            respuesta?.roles ??
            respuesta?.movimientos ??
            respuesta?.registros ??
            respuesta?.notificaciones ??
            []);
        setFilas(lista);
        setTotal(typeof respuesta?.total === 'number' ? respuesta.total : lista.length);
      })
      .catch((fallo: unknown) => {
        if (!vigente) return;
        setFilas([]);
        setTotal(0);
        setError(
          fallo instanceof ApiError
            ? fallo.message
            : 'No se pudieron cargar los datos.',
        );
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [ruta, pagina, size, filtros, disparo]);

  const setFiltros = useCallback(
    (nuevos: Record<string, string | number | undefined>) => {
      setFiltrosInterno(nuevos);
      setPagina(1);
    },
    [],
  );

  const recargar = useCallback(() => setDisparo((valor) => valor + 1), []);

  return {
    filas,
    total,
    cargando,
    error,
    pagina,
    size,
    filtros,
    setFiltros,
    setPagina,
    recargar,
  };
}
