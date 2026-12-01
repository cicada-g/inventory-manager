import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Sistema')
@Controller('health')
export class HealthController {
  constructor(@Inject(DataSource) private readonly dataSource: DataSource) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Estado del servicio y de la base de datos' })
  async estado(): Promise<{ estado: string; baseDeDatos: boolean; version: string }> {
    let baseDeDatos = false;
    try {
      await this.dataSource.query('SELECT 1');
      baseDeDatos = true;
    } catch {
      baseDeDatos = false;
    }
    return {
      estado: baseDeDatos ? 'ok' : 'degradado',
      baseDeDatos,
      version: process.env.npm_package_version ?? '0.1.0',
    };
  }
}
