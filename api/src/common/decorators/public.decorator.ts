import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marca un endpoint como publico: el guard de sesion lo deja pasar.
 * Se usa solo para login, recuperacion de contrasena y health.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
