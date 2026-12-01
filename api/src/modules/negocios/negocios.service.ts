import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NegocioEntity } from '../../database/entities/negocio.entity';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { ActualizarNegocioDto } from './dto/actualizar-negocio.dto';

/**
 * Datos del negocio activo (RF-52) y preferencias (RF-53).
 *
 * Todas las lecturas y escrituras se limitan al negocio_id de la sesion: no
 * existe forma de leer o modificar el negocio de otro (RNF-15).
 */
@Injectable()
export class NegociosService {
  constructor(
    @InjectRepository(NegocioEntity)
    private readonly negocioRepo: Repository<NegocioEntity>,
  ) {}

  async obtener(negocioId: number): Promise<Record<string, unknown>> {
    const negocio = await this.negocioRepo.findOne({ where: { id: negocioId } });
    if (!negocio) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'Negocio no encontrado.', 404);
    }
    return this.presentar(negocio);
  }

  async actualizar(negocioId: number, dto: ActualizarNegocioDto): Promise<Record<string, unknown>> {
    const negocio = await this.negocioRepo.findOne({ where: { id: negocioId } });
    if (!negocio) {
      throw new AppError(CodigoError.NO_ENCONTRADO, 'Negocio no encontrado.', 404);
    }

    if (dto.nombreComercial !== undefined) {
      negocio.nombreComercial = dto.nombreComercial;
    }
    if (dto.razonSocial !== undefined) {
      negocio.razonSocial = dto.razonSocial;
    }
    if (dto.descripcion !== undefined) {
      negocio.descripcion = dto.descripcion;
    }
    if (dto.telefono !== undefined) {
      negocio.telefono = dto.telefono;
    }
    if (dto.correo !== undefined) {
      negocio.correo = dto.correo;
    }
    if (dto.direccion !== undefined) {
      negocio.direccion = dto.direccion;
    }
    if (dto.ciudad !== undefined) {
      negocio.ciudad = dto.ciudad;
    }
    if (dto.tipoNegocioId !== undefined) {
      negocio.tipoNegocioId = dto.tipoNegocioId;
    }

    const guardado = await this.negocioRepo.save(negocio);
    return this.presentar(guardado);
  }

  private presentar(negocio: NegocioEntity): Record<string, unknown> {
    return {
      id: negocio.id,
      nit: negocio.nit,
      nombreComercial: negocio.nombreComercial,
      razonSocial: negocio.razonSocial,
      tipoNegocioId: negocio.tipoNegocioId,
      descripcion: negocio.descripcion,
      telefono: negocio.telefono,
      correo: negocio.correo,
      direccion: negocio.direccion,
      ciudad: negocio.ciudad,
      logo: negocio.logo,
      alertaStockBajo: negocio.alertaStockBajo === 1,
      resumenSemanal: negocio.resumenSemanal === 1,
      estado: negocio.estado,
    };
  }
}
