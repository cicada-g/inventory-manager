import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { AuditService } from './audit.service';

/**
 * Consulta de la bitacora (RF-55, RNF-19).
 *
 * La bitacora es de solo lectura: no hay endpoint para editarla ni borrarla.
 * Solo el Administrador y el Auditor pueden verla (matriz rol-modulo del SRS).
 */
@ApiTags('Auditoria')
@Controller('bitacora')
export class AuditController {
  constructor(private readonly auditoria: AuditService) {}

  @Get()
  @RequirePermissions('AUDITORIA', 'CONSULTAR')
  @ApiOperation({ summary: 'Bitacora de actividades del negocio (solo lectura)' })
  async listar(
    @Query() paginacion: PaginacionDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.auditoria.listar(contexto.negocioId as number, paginacion);
  }
}
