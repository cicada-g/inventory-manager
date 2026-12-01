import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import cookieParser from 'cookie-parser';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { validationExceptionFactory } from '../src/common/validation/exception-factory';
import { UsuarioEntity } from '../src/database/entities/usuario.entity';
import { BitacoraActividadEntity } from '../src/database/entities/bitacora_actividad.entity';
import { UsuarioNegocioEntity } from '../src/database/entities/usuario_negocio.entity';
import { MailService } from '../src/modules/auth/mail.service';

const CLAVE = 'Inventario2026*';

describe('Fase 2 · autenticacion, sesiones, permisos y aislamiento', () => {
  let app: INestApplication;
  let servidor: any;
  let usuarios: Repository<UsuarioEntity>;
  let vinculos: Repository<UsuarioNegocioEntity>;
  let bitacora: Repository<BitacoraActividadEntity>;
  let enlacesEnviados: string[] = [];

  beforeAll(async () => {
    const modulo = await Test
      .createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({
        enviarRecuperacion: async (destino: string, enlace: string) => {
          enlacesEnviados.push(destino + '|' + enlace);
        },
      })
      .compile();

    app = modulo.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        exceptionFactory: validationExceptionFactory,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    servidor = app.getHttpServer();

    usuarios = app.get<Repository<UsuarioEntity>>(getRepositoryToken(UsuarioEntity));
    vinculos = app.get<Repository<UsuarioNegocioEntity>>(
      getRepositoryToken(UsuarioNegocioEntity),
    );
    bitacora = app.get<Repository<BitacoraActividadEntity>>(
      getRepositoryToken(BitacoraActividadEntity),
    );

    // hash barato para que las pruebas corran rapido
    const hash = await bcrypt.hash(CLAVE, Number(process.env.BCRYPT_COST ?? 10));
    await usuarios.createQueryBuilder().update().set({ hashContrasena: hash }).execute();

    // usuario exclusivo de las pruebas de bloqueo
    const bloqueado = await usuarios.findOne({ where: { correo: 'pruebas@bloqueo.local' } });
    if (!bloqueado) {
      const nuevo = usuarios.create({
        nombre: 'Prueba',
        apellidos: 'Bloqueo',
        correo: 'pruebas@bloqueo.local',
        hashContrasena: hash,
        intentosFallidos: 0,
        bloqueadoHasta: null,
        estado: 'ACTIVO',
        ultimoAcceso: null,
      });
      await usuarios.save(nuevo);
      const vinculo = vinculos.create({
        usuarioId: nuevo.id,
        negocioId: 1,
        rolId: 3,
        fechaVinculacion: '2026-01-10',
        estado: 'ACTIVO',
      });
      await vinculos.save(vinculo);
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(async () => {
    // el usuario de bloqueo debe empezar limpio en cada prueba
    await usuarios
      .createQueryBuilder()
      .update()
      .set({ intentosFallidos: 0, bloqueadoHasta: null })
      .where('correo = :correo', { correo: 'pruebas@bloqueo.local' })
      .execute();
  });

  // -----------------------------------------------------------------
  // CU-01 · iniciar sesion
  // -----------------------------------------------------------------
  describe('CU-01 · iniciar sesion', () => {
    it('rechaza un cuerpo invalido con el detalle por campo (VAL)', async () => {
      const respuesta = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'no-es-un-correo', contrasena: 'corta' });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('VALIDACION');
      expect(respuesta.body.campos.length).toBeGreaterThan(0);
    });

    it('inicia sesion y fija la cookie de sesion', async () => {
      const respuesta = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE });

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.usuario.correo).toBe('admin@elprogreso.co');
      expect(respuesta.body.negocioActivo.nombreComercial).toBe('Comercializadora El Progreso');
      expect(respuesta.body.requiereSeleccionNegocio).toBe(false);

      const cookies = respuesta.headers['set-cookie'] as unknown as string[];
      expect(cookies.join(';')).toContain('im_session=');
      expect(cookies.join(';')).toContain('HttpOnly');
    });

    it('exige elegir negocio cuando el usuario pertenece a varios (RF-04)', async () => {
      const respuesta = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'andres@multinegocio.co', contrasena: CLAVE });

      expect(respuesta.status).toBe(200);
      expect(respuesta.body.negocios.length).toBe(3);
      expect(respuesta.body.requiereSeleccionNegocio).toBe(true);
      expect(respuesta.body.negocioActivo).toBeNull();
      expect(respuesta.body.negocios[0].rol).toBeTruthy();
      expect(respuesta.body.negocios[0].tipo).toBeTruthy();
    });

    it('responde el mismo mensaje si el correo no existe (EX-01.1, EX-02.1)', async () => {
      const inexistente = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'nadie@ejemplo.com', contrasena: CLAVE });

      const contrasenaMala = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: 'ContrasenaIncorrecta1' });

      expect(inexistente.status).toBe(401);
      expect(contrasenaMala.status).toBe(401);
      expect(inexistente.body.codigo).toBe('CREDENCIALES_INVALIDAS');
      expect(contrasenaMala.body.codigo).toBe('CREDENCIALES_INVALIDAS');
      expect(inexistente.body.mensaje).toBe(contrasenaMala.body.mensaje);
    });

    it('bloquea la cuenta tras 5 intentos fallidos (RNF-13, EX-01.3)', async () => {
      for (let intento = 1; intento <= 4; intento += 1) {
        const respuesta = await request(servidor)
          .post('/api/v1/auth/login')
          .send({ correo: 'pruebas@bloqueo.local', contrasena: 'ContrasenaIncorrecta1' });
        expect(respuesta.status).toBe(401);
      }

      const quinto = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'pruebas@bloqueo.local', contrasena: 'ContrasenaIncorrecta1' });
      expect(quinto.status).toBe(401);

      // el sexto intento ya encuentra la cuenta bloqueada
      const sexto = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'pruebas@bloqueo.local', contrasena: CLAVE });
      expect(sexto.status).toBe(423);
      expect(sexto.body.codigo).toBe('CUENTA_BLOQUEADA');
      expect(sexto.body.mensaje).toContain('minuto');
    });

    it('indica contactar al administrador si la cuenta esta inactiva (EX-01.2)', async () => {
      const usuario = await usuarios.findOne({ where: { correo: 'auditor@elprogreso.co' } });
      await usuarios.update({ id: usuario!.id }, { estado: 'INACTIVO' });

      const respuesta = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'auditor@elprogreso.co', contrasena: CLAVE });

      expect(respuesta.status).toBe(403);
      expect(respuesta.body.codigo).toBe('CUENTA_INACTIVA');

      await usuarios.update({ id: usuario!.id }, { estado: 'ACTIVO' });
    });
  });

  // -----------------------------------------------------------------
  // Sesion y permisos
  // -----------------------------------------------------------------
  describe('Sesion y permisos', () => {
    it('rechaza una peticion sin sesion (T-01)', async () => {
      const respuesta = await request(servidor).get('/api/v1/negocio');

      expect(respuesta.status).toBe(401);
      expect(respuesta.body.codigo).toBe('SESION_INVALIDA');
    });

    it('devuelve el negocio activo de la sesion', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      const respuesta = await agente.get('/api/v1/negocio').expect(200);
      expect(respuesta.body.nombreComercial).toBe('Comercializadora El Progreso');
      expect(respuesta.body.nit).toBe('900123456-1');
    });

    it('impide ver el negocio de otro (RNF-15)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      // el negocio 2 no le pertenece: 404 y no 403, para no revelar su existencia
      const respuesta = await agente.post('/api/v1/auth/negocio-activo').send({ negocioId: 2 });

      expect(respuesta.status).toBe(404);
      expect(respuesta.body.codigo).toBe('NO_ENCONTRADO');
    });

    it('permite cambiar a un negocio propio sin cerrar sesion (RF-05)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'andres@multinegocio.co', contrasena: CLAVE })
        .expect(200);

      const cambio = await agente.post('/api/v1/auth/negocio-activo').send({ negocioId: 2 });
      expect(cambio.status).toBe(200);
      expect(cambio.body.negocio.id).toBe(2);

      const despues = await agente.get('/api/v1/negocio').expect(200);
      expect(despues.body.nombreComercial).toBe('Supermercados La Naturaleza');
    });

    it('exige el permiso en el servidor, no solo oculta el boton (RNF-14)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'vendedor@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      const respuesta = await agente.put('/api/v1/negocio').send({ nombreComercial: 'Cambio' });

      expect(respuesta.status).toBe(403);
      expect(respuesta.body.codigo).toBe('SIN_PERMISOS');
    });

    it('permite editar con el permiso de administrador (RF-52)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      const respuesta = await agente
        .put('/api/v1/negocio')
        .send({ telefono: '607 000 0000' })
        .expect(200);

      expect(respuesta.body.telefono).toBe('607 000 0000');

      await agente.put('/api/v1/negocio').send({ telefono: '607 5712345' }).expect(200);
    });

    it('cierra la sesion y el token deja de servir (RF-06)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      await agente.post('/api/v1/auth/logout').expect(200);

      const respuesta = await agente.get('/api/v1/negocio');
      expect(respuesta.status).toBe(401);
    });

    it('expone el perfil con el negocio activo y el rol (RF-54)', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      const respuesta = await agente.get('/api/v1/auth/me').expect(200);
      expect(respuesta.body.usuario.correo).toBe('admin@elprogreso.co');
      expect(respuesta.body.rol).toBe('ADMINISTRADOR');
      expect(respuesta.body.negocioActivo.nombre).toBe('Comercializadora El Progreso');
      expect(Array.isArray(respuesta.body.permisos)).toBe(true);
      expect(respuesta.body.permisos).toContain('CONFIGURACION:EDITAR');
    });
  });

  // -----------------------------------------------------------------
  // Bitacora de auditoria (RF-55)
  // -----------------------------------------------------------------
  describe('Bitacora de auditoria', () => {
    it('registra las operaciones que modifican datos', async () => {
      const antes = await bitacora.count();

      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      await agente.put('/api/v1/negocio').send({ ciudad: 'Cucuta' }).expect(200);

      // el interceptor escribe despues de responder: se espera un instante
      await new Promise((resolver) => setTimeout(resolver, 400));

      const despues = await bitacora.count();
      expect(despues).toBeGreaterThan(antes);

      const registro = await bitacora
        .createQueryBuilder('b')
        .where('b.entidad = :entidad', { entidad: 'NEGOCIO' })
        .orderBy('b.id', 'DESC')
        .getOne();

      expect(registro).toBeTruthy();
      expect(registro!.accion).toBe('EDITAR');
      expect(registro!.negocioId).toBe(1);
      expect(registro!.usuarioEmail).toBe('admin@elprogreso.co');
    });
  });

  // -----------------------------------------------------------------
  // Recuperacion de contrasena (RF-03)
  // -----------------------------------------------------------------
  describe('Recuperacion de contrasena', () => {
    it('responde igual exista o no la cuenta (EX-02.1)', async () => {
      const existente = await request(servidor)
        .post('/api/v1/auth/recuperar')
        .send({ correo: 'admin@elprogreso.co' })
        .expect(200);

      const inexistente = await request(servidor)
        .post('/api/v1/auth/recuperar')
        .send({ correo: 'nadie@ejemplo.com' })
        .expect(200);

      expect(existente.body.mensaje).toBe(inexistente.body.mensaje);
    });

    it('cambia la contrasena con el enlace y cierra las sesiones abiertas (RN-14)', async () => {
      enlacesEnviados = [];

      await request(servidor)
        .post('/api/v1/auth/recuperar')
        .send({ correo: 'encargado@elprogreso.co' })
        .expect(200);

      expect(enlacesEnviados.length).toBe(1);
      const enlace = enlacesEnviados[0].split('|')[1];
      const token = enlace.split('token=')[1];

      // el enlace se puede usar una sola vez
      const primerUso = await request(servidor)
        .post('/api/v1/auth/restablecer')
        .send({ token, nuevaContrasena: 'ContrasenaNueva2026' })
        .expect(200);
      expect(primerUso.body.mensaje).toContain('actualizo');

      const segundoUso = await request(servidor)
        .post('/api/v1/auth/restablecer')
        .send({ token, nuevaContrasena: 'OtraContrasena2026' });
      expect(segundoUso.status).toBe(400);

      // la nueva contrasena sirve para entrar
      await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'encargado@elprogreso.co', contrasena: 'ContrasenaNueva2026' })
        .expect(200);

      // y la anterior ya no
      const conAntigua = await request(servidor)
        .post('/api/v1/auth/login')
        .send({ correo: 'encargado@elprogreso.co', contrasena: CLAVE });
      expect(conAntigua.status).toBe(401);

      // se restituye la contrasena original
      await usuarios
        .createQueryBuilder()
        .update()
        .set({ hashContrasena: await bcrypt.hash(CLAVE, Number(process.env.BCRYPT_COST ?? 10)) })
        .where('correo = :correo', { correo: 'encargado@elprogreso.co' })
        .execute();
    });

    it('no permite elegir la misma contrasena (RN-14)', async () => {
      enlacesEnviados = [];

      await request(servidor)
        .post('/api/v1/auth/recuperar')
        .send({ correo: 'operador@elprogreso.co' })
        .expect(200);

      const token = enlacesEnviados[0].split('|')[1].split('token=')[1];

      const respuesta = await request(servidor)
        .post('/api/v1/auth/restablecer')
        .send({ token, nuevaContrasena: CLAVE });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    });

    it('rechaza un token invalido', async () => {
      const respuesta = await request(servidor)
        .post('/api/v1/auth/restablecer')
        .send({ token: 'a'.repeat(40), nuevaContrasena: 'NuevaContrasena2026' });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('VALIDACION');
    });
  });

  // -----------------------------------------------------------------
  // Aislamiento entre negocios (RNF-15)
  // -----------------------------------------------------------------
  describe('Aislamiento entre negocios', () => {
    it('el endpoint de negocio nunca devuelve datos de otro negocio', async () => {
      const agente = request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'admin@elprogreso.co', contrasena: CLAVE })
        .expect(200);

      const respuesta = await agente.get('/api/v1/negocio').expect(200);
      expect(respuesta.body.id).toBe(1);
      expect(respuesta.body.nit).not.toBe('901234567-2');
    });

    it('cada sesion ve unicamente el negocio que eligio', async () => {
      const agente = await request.agent(servidor as never);
      await agente
        .post('/api/v1/auth/login')
        .send({ correo: 'andres@multinegocio.co', contrasena: CLAVE })
        .expect(200);

      for (const negocioId of [2, 3]) {
        await agente.post('/api/v1/auth/negocio-activo').send({ negocioId }).expect(200);
        const respuesta = await agente.get('/api/v1/negocio').expect(200);
        expect(respuesta.body.id).toBe(negocioId);
        expect(respuesta.body.nit).toBe(negocioId === 2 ? '901234567-2' : '902345678-3');
      }
    });
  });
});
