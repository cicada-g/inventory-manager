import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { NotificacionEntity } from '../../database/entities/notificacion.entity';
import { NotificacionLecturaEntity } from '../../database/entities/notificacion_lectura.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';

/**
 * Alertas de stock bajo y agotado (RF-11, RN-11).
 *
 * Reglas:
 *  · solo si el negocio tiene las alertas activadas;
 *  · no se duplica una alerta no leida del mismo producto y tipo;
 *  · la alerta se apaga cuando el stock vuelve a estar por encima del minimo.
 *
 * La lectura es por usuario (AJ-05): la tabla `notificacion_lectura` guarda
 * quien leyo cada alerta, en lugar de una casilla unica para todo el negocio.
 */
@Injectable()
export class NotificacionesService {
  constructor(
    @InjectRepository(NotificacionEntity)
    private readonly repo: Repository<NotificacionEntity>,
    @InjectRepository(NotificacionLecturaEntity)
    private readonly lecturaRepo: Repository<NotificacionLecturaEntity>,
  ) {}

  async evaluar(
    manager: EntityManager,
    negocioId: number,
    producto: { id: number; nombre: string; stockMinimo: number },
    total: number,
  ): Promise<void> {
    const alertasActivas = await manager.query(
      'SELECT alerta_stock_bajo AS activas FROM negocio WHERE id = ?',
      [negocioId],
    );
    const fila = Array.isArray(alertasActivas) ? alertasActivas[0] : alertasActivas;
    if (!fila || Number(fila.activas) !== 1) {
      return;
    }

    const tipo = total <= 0 ? 'AGOTADO' : total <= producto.stockMinimo ? 'STOCK_BAJO' : null;

    if (!tipo) {
      // el stock se recupero: se apagan las alertas que ya no aplican
      await manager.query(
        "UPDATE notificacion SET activa = 0 WHERE negocio_id = ? AND producto_id = ? AND tipo IN ('STOCK_BAJO','AGOTADO') AND activa = 1",
        [negocioId, producto.id],
      );
      return;
    }

    const existentes = await manager.query(
      "SELECT n.id FROM notificacion n " +
        'LEFT JOIN notificacion_lectura nl ON nl.notificacion_id = n.id ' +
        "WHERE n.negocio_id = ? AND n.producto_id = ? AND n.tipo = ? AND n.activa = 1 " +
        'AND nl.notificacion_id IS NULL LIMIT 1',
      [negocioId, producto.id, tipo],
    );

    if (existentes && existentes.length > 0) {
      return;
    }

    const mensaje =
      total <= 0
        ? producto.nombre + ' esta agotado'
        : producto.nombre + ' tiene stock bajo (' + total + ' unidades)';

    await manager.query(
      'INSERT INTO notificacion (negocio_id, tipo, producto_id, mensaje, activa) VALUES (?, ?, ?, ?, 1)',
      [negocioId, tipo, producto.id, mensaje],
    );
  }

  /** Alertas del negocio, con la marca de leidas para este usuario (RF-11). */
  async listar(negocioId: number, usuarioId: number, soloNoLeidas: boolean): Promise<Record<string, unknown>> {
    const filas = await this.repo
      .createQueryBuilder('n')
      .leftJoin('n.producto', 'producto')
      .leftJoin(NotificacionLecturaEntity, 'lectura', 'lectura.notificacion_id = n.id AND lectura.usuario_id = :usuarioId', { usuarioId })
      .select(['n', 'producto'])
      .addSelect('lectura.leida_en', 'leidaEn')
      .where('n.negocio_id = :negocioId', { negocioId })
      .andWhere('n.activa = 1')
      .orderBy('n.creada_en', 'DESC')
      .limit(50)
      .getRawAndEntities();

    let notificaciones = filas.entities.map((n) => {
      const leida = filas.raw.some((f) => Number(f.n_id ?? f.id) === n.id && f.leidaEn);
      return {
        id: n.id,
        tipo: n.tipo,
        mensaje: n.mensaje,
        productoId: n.productoId,
        producto: n.producto?.nombre ?? null,
        creadaEn: n.creadaEn,
        leida,
      };
    });

    if (soloNoLeidas) {
      notificaciones = notificaciones.filter((n) => !n.leida);
    }

    return {
      notificaciones,
      noLeidas: notificaciones.filter((n) => !n.leida).length,
    };
  }

  /** Marca una alerta como leida por este usuario (AJ-05). */
  async marcarLeida(notificacionId: number, usuarioId: number, negocioId: number): Promise<{ mensaje: string }> {
    const notificacion = await this.repo.findOne({ where: { id: notificacionId, negocioId } });
    if (!notificacion) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'La notificacion no existe.', 404);
    }

    await this.lecturaRepo
      .createQueryBuilder()
      .insert()
      .values({ notificacionId, usuarioId })
      .orIgnore()
      .execute();

    return { mensaje: 'Notificacion marcada como leida.' };
  }
}
