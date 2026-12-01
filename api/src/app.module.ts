import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { SessionGuard } from './common/guards/session.guard';
import { validarEntorno } from './config/env.validation';
import { typeOrmOptions } from './config/typeorm.config';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthController } from './modules/health/health.controller';
import { NegociosModule } from './modules/negocios/negocios.module';
import { MovimientosModule } from './modules/movimientos/movimientos.module';
import { CategoriasModule } from './modules/categorias/categorias.module';
import { ProveedoresModule } from './modules/proveedores/proveedores.module';
import { AlmacenesModule } from './modules/almacenes/almacenes.module';
import { ProductosModule } from './modules/productos/productos.module';
import { ExistenciasModule } from './modules/existencias/existencias.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificacionesModule } from './modules/notificaciones/notificaciones.module';
import { ReportesModule } from './modules/reportes/reportes.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { RolesModule } from './modules/roles/roles.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    TypeOrmModule.forRoot(typeOrmOptions()),
    AuthModule,
    AuditModule,
    NegociosModule,
    MovimientosModule,
    CategoriasModule,
    ProveedoresModule,
    AlmacenesModule,
    ProductosModule,
    ExistenciasModule,
    DashboardModule,
    NotificacionesModule,
    ReportesModule,
    UsuariosModule,
    RolesModule,
  ],
  controllers: [HealthController],
  providers: [
    // el orden importa: primero se valida la sesion, luego los permisos
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
