import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { CambioEstadoDto } from '../../common/dto/cambio-estado.dto';
import { ProductosService } from './productos.service';
import { FiltrosProductosDto } from './dto/productos-filtros.dto';
import { ActualizarProductoDto, CrearProductoDto } from './dto/productos.dto';

@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly servicio: ProductosService) {}

  @Get()
  @RequirePermissions('PRODUCTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Listar productos con filtros y estado calculado (RF-13)' })
  async listar(
    @Query() filtros: FiltrosProductosDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get('unidades')
  @RequirePermissions('PRODUCTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Catalogo de unidades de medida' })
  async unidades(): Promise<unknown> {
    return this.servicio.unidades();
  }

  @Get(':id')
  @RequirePermissions('PRODUCTOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Detalle del producto con existencias e historial (RF-14)' })
  async detalle(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Post()
  @RequirePermissions('PRODUCTOS', 'CREAR')
  @Audit('PRODUCTO', 'CREAR')
  @ApiOperation({ summary: 'Registrar producto (RF-12)' })
  async crear(
    @Body() dto: CrearProductoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(':id')
  @RequirePermissions('PRODUCTOS', 'EDITAR')
  @Audit('PRODUCTO', 'EDITAR')
  @ApiOperation({ summary: 'Editar producto (RF-15)' })
  async actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarProductoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizar(id, dto, contexto.negocioId as number);
  }

  @Patch(':id/estado')
  @RequirePermissions('PRODUCTOS', 'ELIMINAR')
  @Audit('PRODUCTO', 'CAMBIAR_ESTADO')
  @ApiOperation({ summary: 'Desactivar o reactivar producto (RF-16)' })
  async cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambioEstadoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.cambiarEstado(id, dto.estado, contexto.negocioId as number);
  }
}
