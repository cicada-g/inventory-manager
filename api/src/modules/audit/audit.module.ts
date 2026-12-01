import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BitacoraActividadEntity } from '../../database/entities/bitacora_actividad.entity';
import { AuditService } from './audit.service';

@Module({
  imports: [TypeOrmModule.forFeature([BitacoraActividadEntity])],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
