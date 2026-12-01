import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { RequestContext } from '../../common/contexto/request-context';
import { ActualizarNegocioDto } from './dto/actualizar-negocio.dto';
import { NegociosService } from './negocios.service';

@ApiTags('Negocio')
@Controller('negocio')
export class NegociosController {
  constructor(private readonly negocios: NegociosService) {}

  @Get()
  @ApiOperation({ summary: 'Datos del negocio activo' })
  async obtener(@CurrentContext() contexto: RequestContext): Promise<unknown> {
    return this.negocios.obtener(contexto.negocioId as number);
  }

  @Put()
  @RequirePermissions('CONFIGURACION', 'EDITAR')
  @Audit('NEGOCIO', 'EDITAR')
  @ApiOperation({ summary: 'Editar los datos del negocio activo (RF-52)' })
  async actualizar(
    @Body() dto: ActualizarNegocioDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    return this.negocios.actualizar(contexto.negocioId as number, dto);
  }
}
