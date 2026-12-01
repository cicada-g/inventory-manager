import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { CambioEstadoDto } from '../../common/dto/cambio-estado.dto';
import { CategoriasService } from './categorias.service';
import { FiltrosCategoriasDto } from './dto/categorias-filtros.dto';
import { CrearCategoriaDto, ActualizarCategoriaDto } from './dto/categorias.dto';
@ApiTags("Categorias")
@Controller("categorias")
export class CategoriasController {
  constructor(private readonly servicio: CategoriasService) {}

  @Get()
  @RequirePermissions("CATEGORIAS", "CONSULTAR")
  @ApiOperation({ summary: "Listar categorias" })
  async listar(
    @Query() filtros: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get(":id")
  @RequirePermissions("CATEGORIAS", "CONSULTAR")
  @ApiOperation({ summary: "Detalle de categorias" })
  async detalle(
    @Param("id", ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Post()
  @RequirePermissions("CATEGORIAS", "CREAR")
  @Audit("CATEGORIAS", "CREAR")
  @ApiOperation({ summary: "Registrar categorias" })
  async crear(
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(":id")
  @RequirePermissions("CATEGORIAS", "EDITAR")
  @Audit("CATEGORIAS", "EDITAR")
  @ApiOperation({ summary: "Editar categorias" })
  async actualizar(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: any,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizar(id, dto, contexto.negocioId as number);
  }

  @Patch(":id/estado")
  @RequirePermissions("CATEGORIAS", "ELIMINAR")
  @Audit("CATEGORIAS", "CAMBIAR_ESTADO")
  @ApiOperation({ summary: "Desactivar o reactivar categorias (RN-05)" })
  async cambiarEstado(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CambioEstadoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.cambiarEstado(id, dto.estado, contexto.negocioId as number);
  }
}
