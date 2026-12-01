import { SetMetadata } from '@nestjs/common';

export const ALLOW_NO_BUSINESS_KEY = 'allowNoBusiness';

/**
 * Permite operar sin negocio activo.
 *
 * Por defecto el guard de sesion EXIGE un negocio activo: es un cierre por
 * defecto (fail closed). Sin esta marca, un endpoint sin negocio devolveria
 * datos cruzados entre negocios (RNF-15).
 */
export const AllowNoBusiness = () => SetMetadata(ALLOW_NO_BUSINESS_KEY, true);
