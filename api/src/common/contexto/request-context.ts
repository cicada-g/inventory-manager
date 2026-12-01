import { Request } from 'express';

/**
 * Contexto de la peticion: quien es el usuario, en que negocio esta y que
 * permisos tiene. Viaja por la peticion y es la unica fuente de verdad para
 * el aislamiento por negocio (RNF-15).
 */
export interface RequestContext {
  sessionId: string;
  usuarioId: number;
  correo: string;
  nombreCompleto: string;
  negocioId: number | null;
  negocioNombre: string | null;
  rolId: number | null;
  rolNombre: string | null;
  /** Claves con el formato MODULO:ACCION (RF-45). */
  permisos: Set<string>;
  recordar: boolean;
  ip: string | null;
  userAgent: string | null;
}

export interface RequestConUsuario extends Request {
  contexto?: RequestContext;
}
