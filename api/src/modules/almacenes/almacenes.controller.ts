import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { CambioEstadoDto } from '../../common/dto/cambio-estado.dto';
import { AlmacenesService } from './almacenes.service';
import { FiltrosAlmacenesDto } from './dto/almacenes-filtros.dto';
import { CrearAlmacenDto, ActualizarAlmacenDto } from './dto/almacenes.dto';
@ApiTags("Almacenes")
@Controller("almacenes")
export class AlmacenesController {
  constructor(private readonly servicio: AlmacenesService) {}

  @Get()
  @RequirePermissions("ALMACENES", "CONSULTAR")
  @ApiOperation({ summary: "Listar almacenes" })
  async listar(
    @Query() filtros: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get(":id")
  @RequirePermissions("ALMACENES", "CONSULTAR")
  @ApiOperation({ summary: "Detalle de almacenes" })
  async detalle(
    @Param("id", ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Post()
  @RequirePermissions("ALMACENES", "CREAR")
  @Audit("ALMACENES", "CREAR")
  @ApiOperation({ summary: "Registrar almacenes" })
  async crear(
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(":id")
  @RequirePermissions("ALMACENES", "EDITAR")
  @Audit("ALMACENES", "EDITAR")
  @ApiOperation({ summary: "Editar almacenes" })
  async actualizar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizar(id, dto, contexto.negocioId as number);
  }

  @Patch(":id/estado")
  @RequirePermissions("ALMACENES", "ELIMINAR")
  @Audit("ALMACENES", "CAMBIAR_ESTADO")
  @ApiOperation({ summary: "Desactivar o reactivar almacenes (RN-05)" })
  async cambiarEstado(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CambioEstadoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.cambiarEstado(id, dto.estado, contexto.negocioId as number);
  }
}
