import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Exige permisos del rol en el negocio activo (RF-07, RNF-14).
 * Se verifican en el servidor, no solo ocultando opciones en la interfaz.
 *
 *   @RequirePermissions('PRODUCTOS', 'CREAR')     -> 'PRODUCTOS:CREAR'
 *   @RequirePermissions('CONFIGURACION:EDITAR')    -> 'CONFIGURACION:EDITAR'
 */
export const RequirePermissions = (...permisos: string[]) => {
  const partes = permisos.map((p) => p.trim().toUpperCase()).filter((p) => p.length > 0);

  if (partes.length === 0) {
    throw new Error('RequirePermissions necesita al menos un permiso');
  }

  // una sola parte ya trae el par completo; varias partes se unen con ':'
  const clave = partes.length === 1 && partes[0].includes(':') ? partes[0] : partes.join(':');

  return SetMetadata(PERMISSIONS_KEY, [clave]);
}
