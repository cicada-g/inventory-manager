import { SetMetadata } from '@nestjs/common';

export const AUDIT_IN_TRANSACTION_KEY = 'auditInTransaction';

/**
 * Marca un endpoint cuya auditoria se escribe DENTRO de la transaccion de la
 * operacion.
 *
 * En los movimientos de inventario la auditoria va dentro de la misma
 * transaccion que el movimiento: si el movimiento existe, su bitacora existe.
 * Con esta marca el interceptor global no escribe una segunda bitacora.
 */
export const AuditoriaEnTransaccion = () => SetMetadata(AUDIT_IN_TRANSACTION_KEY, true);
