import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit';

export interface MetadatosAuditoria {
  entidad: string;
  accion: string;
  descripcion?: string;
}

/**
 * Marca una operacion para que quede registrada en la bitacora (RF-55, AD-12).
 * Solo se auditan las operaciones que modifican datos.
 */
export const Audit = (entidad: string, accion: string, descripcion?: string) =>
  SetMetadata(AUDIT_KEY, { entidad, accion, descripcion } as MetadatosAuditoria);
