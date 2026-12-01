import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { ExistenciasService } from './existencias.service';
import { FiltrosExistenciasDto } from './dto/existencias-filtros.dto';

@ApiTags('Inventario')
@Controller('existencias')
export class ExistenciasController {
  constructor(private readonly servicio: ExistenciasService) {}

  @Get()
  @RequirePermissions('INVENTARIO', 'CONSULTAR')
  @ApiOperation({ summary: 'Existencias por producto y almacen (RF-30)' })
  async listar(
    @Query() filtros: FiltrosExistenciasDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get('productos/:id')
  @RequirePermissions('INVENTARIO', 'CONSULTAR')
  @ApiOperation({ summary: 'Disponibilidad de un producto por almacen (RF-31)' })
  async disponibilidad(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.disponibilidadProducto(id, contexto.negocioId as number);
  }
}
