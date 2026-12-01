import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { CambioEstadoDto } from '../../common/dto/cambio-estado.dto';
import { FiltrosUsuariosDto } from './dto/usuarios-filtros.dto';
import { ActualizarUsuarioDto, CrearUsuarioDto } from './dto/usuarios.dto';
import { UsuariosService } from './usuarios.service';

@ApiTags('Usuarios')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly servicio: UsuariosService) {}

  @Get()
  @RequirePermissions('USUARIOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Usuarios del negocio con su rol y estado (RF-40)' })
  async listar(
    @Query() filtros: FiltrosUsuariosDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(filtros, filtros, contexto.negocioId as number);
  }

  @Get(':id')
  @RequirePermissions('USUARIOS', 'CONSULTAR')
  @ApiOperation({ summary: 'Detalle de un usuario del negocio (RF-40)' })
  async detalle(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Post()
  @RequirePermissions('USUARIOS', 'CREAR')
  @Audit('USUARIO', 'CREAR')
  @ApiOperation({ summary: 'Registrar usuario en el negocio (RF-39)' })
  async crear(
    @Body() dto: CrearUsuarioDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(':id')
  @RequirePermissions('USUARIOS', 'EDITAR')
  @Audit('USUARIO', 'EDITAR')
  @ApiOperation({ summary: 'Editar datos, rol o contrasena (RF-41)' })
  async actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarUsuarioDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizar(id, dto, contexto.negocioId as number);
  }

  @Patch(':id/estado')
  @RequirePermissions('USUARIOS', 'ELIMINAR')
  @Audit('USUARIO', 'CAMBIAR_ESTADO')
  @ApiOperation({ summary: 'Desactivar o reactivar usuario (RF-42)' })
  async cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambioEstadoDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.cambiarEstado(id, dto.estado, contexto.negocioId as number);
  }
}
