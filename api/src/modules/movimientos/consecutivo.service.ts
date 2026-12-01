import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

/**
 * Numeracion consecutiva de movimientos por negocio (RF-35, RN-07).
 *
 * El numero se genera DENTRO de la transaccion del movimiento:
 *
 *   UPDATE negocio SET consecutivo_movimiento = LAST_INSERT_ID(consecutivo_movimiento + 1)
 *
 * El bloqueo de la fila del negocio serializa la numeracion: dos movimientos
 * simultaneos no pueden obtener el mismo numero ni dejar huecos.
 */
@Injectable()
export class ConsecutivoService {
  async siguiente(manager: EntityManager, negocioId: number): Promise<string> {
    await manager.query(
      'UPDATE negocio SET consecutivo_movimiento = LAST_INSERT_ID(consecutivo_movimiento + 1) WHERE id = ?',
      [negocioId],
    );

    const filas = await manager.query('SELECT LAST_INSERT_ID() AS valor');
    const valor = Array.isArray(filas) ? filas[0].valor : filas?.valor;
    const numero = Number(valor);

    if (!Number.isFinite(numero) || numero < 1) {
      throw new Error('No se pudo generar el consecutivo de movimiento');
    }

    return 'MOV-' + String(numero).padStart(4, '0');
  }
}
