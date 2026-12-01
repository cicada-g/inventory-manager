import { EntityManager, Repository } from 'typeorm';
import { ExistenciaEntity } from '../../database/entities/existencia.entity';

/**
 * Operaciones sobre existencias que SIEMPRE se ejecutan dentro de la
 * transaccion del movimiento (M-07 y M-08 comparten servicio y transaccion,
 * segun el SDD 6.2).
 *
 * El bloqueo pesimista (SELECT ... FOR UPDATE) es lo que impide que dos
 * salidas simultaneas dejen el inventario en negativo (RNF-16, RN-07).
 */
export class InventarioService {
  /**
   * Bloquea la fila de existencia del producto en el almacen.
   *
   * Si la fila no existe todavia, la crea y vuelve a bloquearla: sin este
   * segundo bloqueo, dos movimientos concurrentes sobre un par que aun no
   * tiene fila podrian chocar en la restriccion de unicidad.
   */
  async bloquearExistencia(
    manager: EntityManager,
    negocioId: number,
    productoId: number,
    almacenId: number,
  ): Promise<ExistenciaEntity> {
    const repo = manager.getRepository(ExistenciaEntity);

    let existencia = await this.buscarBloqueada(repo, productoId, almacenId);
    if (existencia) {
      return existencia;
    }

    try {
      await repo.insert({
        negocioId,
        productoId,
        almacenId,
        cantidadActual: 0,
      });
    } catch (error) {
      // otro movimiento inserto la fila entre medio: se bloquea la suya
      if (!esViolacionDeUnicidad(error)) {
        throw error;
      }
    }

    const creada = await this.buscarBloqueada(repo, productoId, almacenId);
    if (!creada) {
      throw new Error('No se pudo crear ni bloquear la existencia del producto');
    }
    return creada;
  }

  /** Suma o resta existencias con la fila ya bloqueada. */
  async modificarExistencia(
    repo: Repository<ExistenciaEntity>,
    existencia: ExistenciaEntity,
    delta: number,
  ): Promise<number> {
    const nueva = existencia.cantidadActual + delta;

    if (nueva < 0) {
      // defensivo: la validacion deberia haberlo impedido antes (RN-07)
      throw new Error('La existencia no puede quedar negativa');
    }

    await repo.update(existencia.id, { cantidadActual: nueva });
    existencia.cantidadActual = nueva;
    return nueva;
  }

  /** Total de un producto en TODOS los almacenes del negocio (RN-01). */
  async totalDelProducto(manager: EntityManager, negocioId: number, productoId: number): Promise<number> {
    const filas = await manager.query(
      'SELECT COALESCE(SUM(cantidad_actual), 0) AS total FROM existencia WHERE negocio_id = ? AND producto_id = ?',
      [negocioId, productoId],
    );
    const total = Array.isArray(filas) ? filas[0].total : filas?.total;
    return Number(total ?? 0);
  }

  private async buscarBloqueada(
    repo: Repository<ExistenciaEntity>,
    productoId: number,
    almacenId: number,
  ): Promise<ExistenciaEntity | null> {
    return repo
      .createQueryBuilder('e')
      .setLock('pessimistic_write')
      .where('e.producto_id = :productoId AND e.almacen_id = :almacenId', { productoId, almacenId })
      .getOne();
  }
}

function esViolacionDeUnicidad(error: unknown): boolean {
  const codigo = (error as { errno?: number })?.errno;
  return codigo === 1062 || codigo === 1452;
}
