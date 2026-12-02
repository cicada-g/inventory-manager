import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { AuditoriaEnTransaccion } from '../../common/decorators/audit-in-transaction.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { AjusteDto, AnularMovimientoDto, EntradaDto, SalidaDto } from './dto/movimientos.dto';
import { FiltrosMovimientosDto } from './dto/filtros-movimientos.dto';
import { MovimientosService } from './movimientos.service';

@ApiTags('Movimientos')
@Controller('movimientos')
export class MovimientosController {
  constructor(private readonly movimientos: MovimientosService) {}

  @Get('motivos')
  @RequirePermissions('MOVIMIENTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Motivos de salida y de ajuste' })
  async motivos(@Query('tipo') tipo?: 'SALIDA' | 'AJUSTE'): Promise<unknown> {
    return this.movimientos.motivos(tipo);
  }

  @Post('entradas')
  @RequirePermissions('ENTRADAS', 'CREAR')
  @AuditoriaEnTransaccion()
  @ApiOperation({ summary: 'Registrar entrada de mercancia (RF-33)' })
  @ApiResponse({ status: 201, description: 'Movimiento creado' })
  @ApiResponse({ status: 422, description: 'Regla de negocio incumplida (EX-24.x)' })
  async registrarEntrada(
    @Body() dto: EntradaDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.registrarEntrada(dto, contexto);
  }

  @Post('salidas')
  @RequirePermissions('SALIDAS', 'CREAR')
  @AuditoriaEnTransaccion()
  @ApiOperation({ summary: 'Registrar salida de mercancia (RF-34)' })
  @ApiResponse({ status: 422, description: 'Existencias insuficientes (EX-25.1)' })
  async registrarSalida(
    @Body() dto: SalidaDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.registrarSalida(dto, contexto);
  }

  @Post('ajustes')
  @RequirePermissions('AJUSTES', 'CREAR')
  @AuditoriaEnTransaccion()
  @ApiOperation({ summary: 'Aplicar un ajuste de inventario (RF-32)' })
  async registrarAjuste(
    @Body() dto: AjusteDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.registrarAjuste(dto, contexto);
  }

  @Post(':id/anular')
  @RequirePermissions('MOVIMIENTOS', 'EDITAR')
  @AuditoriaEnTransaccion()
  @Audit('MOVIMIENTO', 'ANULAR')
  @ApiOperation({ summary: 'Anular un movimiento con el movimiento contrario (RN-06)' })
  async anular(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AnularMovimientoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.anular(id, dto, contexto);
  }

  @Get()
  @RequirePermissions('MOVIMIENTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Historial de movimientos con filtros (RF-36)' })
  async listar(
    @Query() filtros: FiltrosMovimientosDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.listar(
      filtros,
      { limite: filtros.limite, size: filtros.size, orden: filtros.orden },
      contexto.negocioId as number,
    );
  }

  @Get(':id')
  @RequirePermissions('MOVIMIENTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Detalle de un movimiento (RF-37)' })
  async detalle(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.movimientos.detalle(id, contexto.negocioId as number);
  }
}
