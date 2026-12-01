import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { CambioEstadoDto } from '../../common/dto/cambio-estado.dto';
import { ProveedoresService } from './proveedores.service';
import { FiltrosProveedoresDto } from './dto/proveedores-filtros.dto';
import { CrearProveedorDto, ActualizarProveedorDto } from './dto/proveedores.dto';
@ApiTags("Proveedores")
@Controller("proveedores")
export class ProveedoresController {
  constructor(private readonly servicio: ProveedoresService) {}

  @Get()
  @RequirePermissions("PROVEEDORES", "CONSULTAR")
  @ApiOperation({ summary: "Listar proveedores" })
  async listar(
    @Query() filtros: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get(":id")
  @RequirePermissions("PROVEEDORES", "CONSULTAR")
  @ApiOperation({ summary: "Detalle de proveedores" })
  async detalle(
    @Param("id", ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Post()
  @RequirePermissions("PROVEEDORES", "CREAR")
  @Audit("PROVEEDORES", "CREAR")
  @ApiOperation({ summary: "Registrar proveedores" })
  async crear(
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(":id")
  @RequirePermissions("PROVEEDORES", "EDITAR")
  @Audit("PROVEEDORES", "EDITAR")
  @ApiOperation({ summary: "Editar proveedores" })
  async actualizar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizar(id, dto, contexto.negocioId as number);
  }

  @Patch(":id/estado")
  @RequirePermissions("PROVEEDORES", "ELIMINAR")
  @Audit("PROVEEDORES", "CAMBIAR_ESTADO")
  @ApiOperation({ summary: "Desactivar o reactivar proveedores (RN-05)" })
  async cambiarEstado(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CambioEstadoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.cambiarEstado(id, dto.estado, contexto.negocioId as number);
  }
}
