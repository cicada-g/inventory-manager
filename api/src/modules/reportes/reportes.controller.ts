import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { ExportarReporteDto } from './dto/exportar-reporte.dto';
import { FiltrosReporteDto } from './dto/filtros-reporte.dto';
import { ReportesService } from './reportes.service';

@ApiTags('Reportes')
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportes: ReportesService) {}

  @Get('inventario')
  @RequirePermissions('REPORTES', 'CONSULTAR')
  @ApiOperation({ summary: 'Reporte general de inventario con valor y estado (RF-48)' })
  async inventario(
    @Query() filtros: FiltrosReporteDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.reportes.inventario(contexto.negocioId as number, filtros);
  }

  @Get('stock-bajo')
  @RequirePermissions('REPORTES', 'CONSULTAR')
  @ApiOperation({ summary: 'Productos con stock bajo y agotados (RF-49)' })
  async stockBajo(
    @Query() filtros: FiltrosReporteDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.reportes.stockBajo(contexto.negocioId as number, filtros);
  }

  @Get('movimientos')
  @RequirePermissions('REPORTES', 'CONSULTAR')
  @ApiOperation({ summary: 'Historial de operaciones (RF-50)' })
  async movimientos(
    @Query() filters: FiltrosReporteDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.reportes.movimientos(contexto.negocioId as number, filters);
  }

  @Get('entradas-salidas')
  @RequirePermissions('REPORTES', 'CONSULTAR')
  @ApiOperation({ summary: 'Entradas versus salidas por mes (RF-50)' })
  async entradasSalidas(
    @Query() filtros: FiltrosReporteDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.reportes.entradasSalidas(contexto.negocioId as number, filtros);
  }

  @Get('exportar')
  @RequirePermissions('REPORTES', 'EXPORTAR')
  @ApiProduces('application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @ApiOperation({ summary: 'Exportar un reporte a PDF o Excel (RF-51)' })
  async exportar(
    @Query() filtros: ExportarReporteDto,
    @CurrentContext() contexto: RequestContext,
    @Res() respuesta: Response,
  ): Promise<void> {
    const resultado = await this.reportes.exportar(
      filtros.reporte ?? 'inventario',
      filtros.formato === 'xlsx' ? 'xlsx' : 'pdf',
      contexto.negocioId as number,
      filtros,
      contexto,
    );

    respuesta.setHeader('Content-Type', resultado.contentType);
    respuesta.setHeader('Content-Disposition', 'attachment; filename="' + resultado.nombreArchivo + '"');
    respuesta.setHeader('Content-Length', resultado.buffer.length);
    respuesta.end(resultado.buffer);
  }
}
