import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { PaginacionDto } from '../../common/dto/paginacion.dto';
import { ActualizarPermisosDto, CrearRolDto } from './dto/roles.dto';
import { RolesService } from './roles.service';

@ApiTags('Roles y permisos')
@Controller('roles')
export class RolesController {
  constructor(private readonly servicio: RolesService) {}

  @Get()
  @RequirePermissions('ROLES', 'CONSULTAR')
  @ApiOperation({ summary: 'Roles del negocio con usuarios y estado (RF-43)' })
  async listar(
    @Query() paginacion: PaginacionDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.listar(paginacion, contexto.negocioId as number);
  }

  @Get('catalogo-permisos')
  @RequirePermissions('ROLES', 'CONSULTAR')
  @ApiOperation({ summary: 'Catalogo completo de permisos del sistema' })
  async catalogo(): Promise<unknown> {
    return this.servicio.catalogoPermisos();
  }

  @Get(':id')
  @RequirePermissions('ROLES', 'CONSULTAR')
  @ApiOperation({ summary: 'Detalle de un rol con sus permisos (RF-43)' })
  async detalle(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.detalle(id, contexto.negocioId as number);
  }

  @Get(':id/permisos')
  @RequirePermissions('ROLES', 'CONSULTAR')
  @ApiOperation({ summary: 'Permisos del rol (RF-45)' })
  async permisos(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    const rol = await this.servicio.detalle(id, contexto.negocioId as number);
    return { id: rol.id, permisos: rol.permisos };
  }

  @Post()
  @RequirePermissions('ROLES', 'CREAR')
  @Audit('ROL', 'CREAR')
  @ApiOperation({ summary: 'Crear un rol personalizado (RF-44)' })
  async crear(
    @Body() dto: CrearRolDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.crear(dto, contexto.negocioId as number);
  }

  @Put(':id/permisos')
  @RequirePermissions('ROLES', 'EDITAR')
  @Audit('ROL', 'EDITAR_PERMISOS')
  @ApiOperation({ summary: 'Configurar los permisos de un rol (RF-45)' })
  async actualizarPermisos(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarPermisosDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.actualizarPermisos(id, dto, contexto.negocioId as number);
  }

  @Delete(':id')
  @RequirePermissions('ROLES', 'ELIMINAR')
  @Audit('ROL', 'ELIMINAR')
  @ApiOperation({ summary: 'Eliminar un rol personalizado sin usuarios (RF-46)' })
  async eliminar(
    @Param('id', ParseIntPipe) id: number,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.servicio.eliminar(id, contexto.negocioId as number);
  }
}
