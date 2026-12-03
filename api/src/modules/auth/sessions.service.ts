import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { SesionEntity } from '../../database/entities/sesion.entity';

export interface SesionCreada {
  token: string;
  sesion: SesionEntity;
}

export const COOKIE_SESION = 'im_session';

/**
 * Sesiones en servidor (AD-06, AJ-02, RNF-13).
 *
 * - La cookie lleva un token aleatorio de 32 bytes; en la base solo se guarda
 *   su SHA-256. Quien lea la base no puede suplantar a nadie.
 * - La expiracion es deslizante: cada peticion valida renueva la ventana
 *   (30 minutos de inactividad, o 7 dias con Recordar sesion).
 */
@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @InjectRepository(SesionEntity)
    private readonly sesionRepo: Repository<SesionEntity>,
  ) {}

  static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async crear(
    usuarioId: number,
    recordar: boolean,
    ip: string | null,
    userAgent: string | null,
    minutosInactividad: number,
    diasRecordar: number,
  ): Promise<SesionCreada> {
    const token = randomBytes(32).toString('base64url');
    const ahora = new Date();
    const expiraEn = new Date(
      ahora.getTime() + (recordar ? diasRecordar * 24 * 60 * 60 * 1000 : minutosInactividad * 60 * 1000),
    );

    const sesion = this.sesionRepo.create({
      tokenHash: SessionsService.hashToken(token),
      usuarioId,
      negocioId: null,
      creadaEn: ahora,
      ultimaActividad: ahora,
      expiraEn,
      recordar: recordar ? 1 : 0,
      ip,
      userAgent,
    });

    const guardada = await this.sesionRepo.save(sesion);
    return { token, sesion: guardada };
  }

  /** Busca la sesion y renueva su ventana de expiracion (RNF-13). */
  async validarYRenovar(
    token: string,
    minutosInactividad: number,
    diasRecordar: number,
  ): Promise<SesionEntity | null> {
    const tokenHash = SessionsService.hashToken(token);
    const sesion = await this.sesionRepo.findOne({ where: { tokenHash } });

    if (!sesion) {
      return null;
    }

    const ahora = new Date();
    if (sesion.expiraEn.getTime() <= ahora.getTime()) {
      await this.sesionRepo.delete({ tokenHash });
      return null;
    }

    // La ventana de expiracion es deslizante, pero renovarla en CADA peticion
    // significa una escritura por peticion: con cien usuarios concurrentes eso
    // satura la base sin aporta nada. Se renueva como maximo una vez por
    // minuto, con un desvio de un minuto sobre la ventana de inactividad.
    const ventana =
      sesion.recordar ? diasRecordar * 24 * 60 * 60 * 1000 : minutosInactividad * 60 * 1000;

    if (ahora.getTime() - sesion.ultimaActividad.getTime() >= 60_000) {
      sesion.ultimaActividad = ahora;
      sesion.expiraEn = new Date(ahora.getTime() + ventana);
      await this.sesionRepo.save(sesion);
    }

    return sesion;
  }

  /** Cambia el negocio activo de la sesion (RF-05). */
  async actualizarNegocio(tokenHash: string, negocioId: number): Promise<void> {
    await this.sesionRepo.update({ tokenHash }, { negocioId });
  }

  async destruir(tokenHash: string): Promise<void> {
    await this.sesionRepo.delete({ tokenHash });
  }

  /** Al desactivar un usuario se eliminan todas sus sesiones (HU-30). */
  async destruirPorUsuario(usuarioId: number): Promise<void> {
    await this.sesionRepo.delete({ usuarioId });
  }
}
