import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { AllowNoBusiness } from '../../common/decorators/allow-no-business.decorator';
import { Audit } from '../../common/decorators/audit.decorator';
import { CurrentContext } from '../../common/decorators/current-context.decorator';
import { CodigoError } from '../../common/codigos-error';
import { AppError } from '../../common/errors/app-error';
import { RequestContext } from '../../common/contexto/request-context';
import { RateLimitService } from '../../common/rate-limit/rate-limit.service';
import { AuthService } from './auth.service';
import { COOKIE_SESION, SessionsService } from './sessions.service';
import { LoginDto } from './dto/login.dto';
import { SeleccionarNegocioDto } from './dto/negocio.dto';
import { RecuperarContrasenaDto, RestablecerContrasenaDto } from './dto/recuperacion.dto';

@ApiTags('Autenticacion')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sesiones: SessionsService,
    private readonly config: ConfigService,
    private readonly rateLimit: RateLimitService,
  ) {}

  // ------------------------------------------------------------------
  // RF-01, RF-02 · iniciar sesion
  // ------------------------------------------------------------------
  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Iniciar sesion con correo y contrasena' })
  @ApiResponse({ status: 200, description: 'Sesion iniciada' })
  @ApiResponse({ status: 401, description: 'Credenciales incorrectas (EX-01.1)' })
  @ApiResponse({ status: 403, description: 'Cuenta inactiva (EX-01.2)' })
  @ApiResponse({ status: 423, description: 'Cuenta bloqueada (EX-01.3)' })
  async login(
    @Body() dto: LoginDto,
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<unknown> {
    this.limitar('login', peticion);

    const resultado = await this.auth.login(
      dto,
      peticion.ip ?? null,
      peticion.headers['user-agent'] ?? null,
    );

    this.fijarCookie(respuesta, resultado.token, resultado.expiraEn, resultado.recordar);

    return resultado.respuesta;
  }

  // ------------------------------------------------------------------
  // RF-06 · cerrar sesion
  // ------------------------------------------------------------------
  @Post('logout')
  @HttpCode(200)
  @AllowNoBusiness()
  @Audit('SESION', 'CERRAR')
  @ApiOperation({ summary: 'Cerrar la sesion actual' })
  async logout(
    @CurrentContext() contexto: RequestContext,
    @Res({ passthrough: true }) respuesta: Response,
  ): Promise<{ mensaje: string }> {
    await this.sesiones.destruir(contexto.sessionId);
    this.limpiarCookie(respuesta);
    return { mensaje: 'Sesion cerrada correctamente.' };
  }

  // ------------------------------------------------------------------
  // RF-54 · perfil del usuario
  // ------------------------------------------------------------------
  @Get('me')
  @AllowNoBusiness()
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  async me(
    @CurrentContext() contexto: RequestContext,
  ): Promise<unknown> {
    const perfil = await this.auth.perfil(contexto.usuarioId);
    return {
      ...perfil,
      negocioActivo: contexto.negocioId
        ? { id: contexto.negocioId, nombre: contexto.negocioNombre }
        : null,
      rol: contexto.rolNombre,
      permisos: Array.from(contexto.permisos),
    };
  }

  // ------------------------------------------------------------------
  // RF-04 · negocios del usuario
  // ------------------------------------------------------------------
  @Get('negocios')
  @AllowNoBusiness()
  @ApiOperation({ summary: 'Negocios del usuario con su tipo y su rol' })
  async negocios(@CurrentContext() contexto: RequestContext): Promise<unknown> {
    return { negocios: await this.auth.listarNegocios(contexto.usuarioId) };
  }

  // ------------------------------------------------------------------
  // RF-05 · cambiar de negocio sin cerrar sesion
  // ------------------------------------------------------------------
  @Post('negocio-activo')
  @HttpCode(200)
  @AllowNoBusiness()
  @Audit('NEGOCIO', 'CAMBIAR_NEGOCIO_ACTIVO')
  @ApiOperation({ summary: 'Cambiar el negocio activo de la sesion' })
  async cambiarNegocio(
    @Body() dto: SeleccionarNegocioDto,
    @CurrentContext() contexto: RequestContext,
  ): Promise<{ negocio: unknown }> {
    const negocio = await this.auth.cambiarNegocio(
      contexto.usuarioId,
      dto,
      contexto.sessionId,
    );
    return { negocio };
  }

  // ------------------------------------------------------------------
  // RF-03 · recuperar contrasena
  // ------------------------------------------------------------------
  @Public()
  @Post('recuperar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Solicitar enlace de recuperacion de contrasena' })
  @ApiResponse({ status: 200, description: 'Respuesta identica exista o no la cuenta (EX-02.1)' })
  async recuperar(
    @Body() dto: RecuperarContrasenaDto,
    @Req() peticion: Request,
  ): Promise<{ mensaje: string }> {
    this.limitar('recuperar', peticion);
    return this.auth.recuperar(dto);
  }

  @Public()
  @Post('restablecer')
  @HttpCode(200)
  @ApiOperation({ summary: 'Restablecer la contrasena con el token recibido' })
  async restablecer(@Body() dto: RestablecerContrasenaDto): Promise<{ mensaje: string }> {
    return this.auth.restablecer(dto);
  }

  // ------------------------------------------------------------------
  // Utilidades
  // ------------------------------------------------------------------
  private limitar(ambito: string, peticion: Request): void {
    const clave = ambito + ':' + (peticion.ip ?? 'desconocido');
    if (!this.rateLimit.permitir(clave)) {
      throw new AppError(
        CodigoError.DEMASIADAS_SOLICITUDES,
        'Demasiados intentos. Espere un momento e intente de nuevo.',
        429,
      );
    }
  }

  private fijarCookie(
    respuesta: Response,
    token: string,
    expiraEn: Date,
    recordar: boolean,
  ): void {
    const seguro = String(this.config.get('COOKIE_SECURE', 'false')) === 'true';
    const segundos = Math.max(0, Math.floor((expiraEn.getTime() - Date.now()) / 1000));

    respuesta.cookie(COOKIE_SESION, token, {
      httpOnly: true,
      secure: seguro,
      sameSite: 'lax',
      path: '/',
      maxAge: segundos * 1000,
    });
  }

  private limpiarCookie(respuesta: Response): void {
    const seguro = String(this.config.get('COOKIE_SECURE', 'false')) === 'true';
    respuesta.clearCookie(COOKIE_SESION, {
      httpOnly: true,
      secure: seguro,
      sameSite: 'lax',
      path: '/',
    });
  }
}
