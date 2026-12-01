import { Controller, Get, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { NotificacionesService } from './notificaciones.service';

@ApiTags('Notificaciones')
@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notificaciones: NotificacionesService) {}

  @Get()
  @RequirePermissions('DASHBOARD', 'CONSULTAR')
  @ApiOperation({ summary: 'Alertas del negocio con el contador de no leidas (RF-11)' })
  async listar(
    @Query('soloNoLeidas') soloNoLeidas: string | undefined,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.notificaciones.listar(
      contexto.negocioId as number,
      contexto.usuarioId,
      soloNoLeidas === 'true',
    );
  }

  @Patch(':id/leida')
  @RequirePermissions('DASHBOARD', 'CONSULTAR')
  @ApiOperation({ summary: 'Marcar una alerta como leida (solo para este usuario)' })
  async marcarLeida(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.notificaciones.marcarLeida(id, contexto.usuarioId, contexto.negocioId as number);
  }
}
