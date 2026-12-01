import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @RequirePermissions('DASHBOARD', 'CONSULTAR')
  @ApiOperation({ summary: 'Indicadores, grafica de 6 meses y actividad reciente (RF-08 a RF-10)' })
  async indicadores(@CurrentContext() contexto: RequestContext): Promise<unknown> {
    const negocioId = contexto.negocioId as number;
    return {
      indicadores: await this.dashboard.indicadores(negocioId),
      movimientosMensuales: await this.dashboard.movimientosMensuales(negocioId),
      ultimosMovimientos: await this.dashboard.ultimosMovimientos(negocioId),
      productosConExistenciasBajas: await this.dashboard.productosConExistenciasBajas(negocioId),
      actividadReciente: await this.dashboard.actividadReciente(negocioId),
    };
  }
}
