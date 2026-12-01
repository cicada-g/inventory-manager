import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import ExcelJS from 'exceljs';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { validationExceptionFactory } from '../src/common/validation/exception-factory';
import { UsuarioEntity } from '../src/database/entities/usuario.entity';
import { UsuarioNegocioEntity } from '../src/database/entities/usuario_negocio.entity';
import { RolEntity } from '../src/database/entities/rol.entity';

const CLAVE = 'Inventario2026*';

/**
 * Parser de respuestas binarias: supertest no decodifica los PDF y XLSX por
 * defecto, asi que sin esto llega el cuerpo vacio.
 */
function binario(res: any, callback: any): void {
  res.setEncoding('binary');
  let datos = '';
  res.on('data', (trozo: string) => (datos += trozo));
  res.on('end', () => callback(null, Buffer.from(datos, 'binary')));
}

describe('Fase 4 · dashboard, notificaciones, reportes, usuarios y roles', () => {
  let app: INestApplication;
  let servidor: any;
  let usuarios: Repository<UsuarioEntity>;
  let vinculos: Repository<UsuarioNegocioEntity>;
  let roles: Repository<RolEntity>;

  const agente = () => request.agent(servidor as never);

  async function entrar(correo = 'admin@elprogreso.co') {
    const cliente = agente();
    const respuesta = await cliente
      .post('/api/v1/auth/login')
      .send({ correo, contrasena: CLAVE });
    expect(respuesta.status).toBe(200);
    return cliente;
  }

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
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
    vinculos = app.get<Repository<UsuarioNegocioEntity>>(getRepositoryToken(UsuarioNegocioEntity));
    roles = app.get<Repository<RolEntity>>(getRepositoryToken(RolEntity));
  });

  afterAll(async () => {
    await app?.close();
  });

  // =================================================================
  // Dashboard (RF-08 a RF-11)
  // =================================================================
  describe('Dashboard', () => {
    it('los indicadores cuadran entre si', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/dashboard').expect(200);
      const k = respuesta.body.indicadores;

      expect(k.totalProductos).toBe(k.disponibles + k.stockBajo + k.agotados);
      expect(k.valorInventario).toBeGreaterThan(0);
    });

    it('la grafica muestra los ultimos seis meses (RF-09)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/dashboard').expect(200);

      const meses = respuesta.body.movimientosMensuales;
      expect(meses.length).toBeGreaterThan(0);
      expect(meses.length).toBeLessThanOrEqual(7);
      for (const mes of meses) {
        expect(mes.mes).toMatch(/^\d{4}-\d{2}$/);
      }
    });

    it('trae los ultimos movimientos y la actividad reciente (RF-10)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/dashboard').expect(200);

      expect(Array.isArray(respuesta.body.ultimosMovimientos)).toBe(true);
      expect(Array.isArray(respuesta.body.productosConExistenciasBajas)).toBe(true);
      expect(Array.isArray(respuesta.body.actividadReciente)).toBe(true);
    });
  });

  // =================================================================
  // Notificaciones (RF-11, AJ-05)
  // =================================================================
  describe('Notificaciones', () => {
    it('lista las alertas con el contador de no leidas', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/notificaciones').expect(200);

      expect(Array.isArray(respuesta.body.notificaciones)).toBe(true);
      expect(typeof respuesta.body.noLeidas).toBe('number');
    });

    it('marca una alerta como leida solo para ese usuario (AJ-05)', async () => {
      const admin = await entrar();
      const listado = await admin.get('/api/v1/notificaciones').expect(200);

      const pendiente = listado.body.notificaciones.find((n: any) => !n.leida);
      expect(pendiente).toBeTruthy();

      const antes = listado.body.noLeidas;
      await admin.patch('/api/v1/notificaciones/' + pendiente.id + '/leida').expect(200);

      const despues = await admin.get('/api/v1/notificaciones').expect(200);
      expect(despues.body.noLeidas).toBe(antes - 1);

      // otro usuario del mismo negocio sigue sin haberla leido
      const encargado = await entrar('encargado@elprogreso.co');
      const vistaOtro = await encargado.get('/api/v1/notificaciones').expect(200);
      const misma = vistaOtro.body.notificaciones.find((n: any) => n.id === pendiente.id);
      expect(misma.leida).toBe(false);
    });
  });
  // =================================================================
  // Reportes y exportacion (RF-47 a RF-51)
  // =================================================================
  describe('Reportes', () => {
    it('el reporte de inventario trae existencias, valor y estado', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/reportes/inventario?limite=20').expect(200);

      expect(respuesta.body.titulo).toContain('inventario');
      expect(respuesta.body.columnas.length).toBe(8);
      expect(respuesta.body.filas.length).toBeGreaterThan(0);

      const fila = respuesta.body.filas[0];
      expect(['DISPONIBLE', 'STOCK_BAJO', 'AGOTADO']).toContain(fila[6]);
    });

    it('el filtro por tipo de movimiento se aplica (RF-47)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .get('/api/v1/reportes/movimientos?tipoMovimiento=SALIDA&limite=10')
        .expect(200);

      for (const fila of respuesta.body.filas) {
        expect(fila[1]).toBe('SALIDA');
      }
    });

    it('exporta a PDF con el nombre del negocio, la fecha y el usuario (RN-35.3)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .get('/api/v1/reportes/exportar?formato=pdf&reporte=stock-bajo')
        .expect(200);

      expect(respuesta.headers['content-type']).toContain('application/pdf');
      expect(respuesta.headers['content-disposition']).toContain('reporte_stock-bajo_comercializadora_el_progreso');
      expect(respuesta.headers['content-disposition']).toContain('admin');
      expect(respuesta.body.slice(0, 4).toString()).toBe('%PDF');
    });

    it('exporta a Excel y el archivo es legible', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .get('/api/v1/reportes/exportar?formato=xlsx&reporte=entradas-salidas')
        .buffer(true)
        .parse(binario)
        .expect(200);

      expect(respuesta.headers['content-type']).toContain('spreadsheetml');
      expect(respuesta.body.length).toBeGreaterThan(1000);
      // firma del formato zip (PK)
      expect(respuesta.body.slice(0, 2).toString()).toBe('PK');
    });

    it('lo exportado corresponde exactamente a lo filtrado (criterio de la fase)', async () => {
      const cliente = await entrar();

      const json = await cliente.get('/api/v1/reportes/inventario?limite=25').expect(200);
      const descarga = await cliente
        .get('/api/v1/reportes/exportar?formato=xlsx&reporte=inventario&limite=25')
        .buffer(true)
        .parse(binario)
        .expect(200);

      expect(json.body.filas.length).toBe(25);
      expect(descarga.headers['content-disposition']).toContain('reporte_inventario');

      // el excel tiene exactamente las mismas filas que el reporte en pantalla
      const libro = new ExcelJS.Workbook();
      await libro.xlsx.load(descarga.body as unknown as ExcelJS.Buffer);
      const hoja = libro.worksheets[0];
      expect(hoja.rowCount).toBe(json.body.filas.length + 1);

      const skuExportado = hoja.getCell(2, 1).value;
      const nombreExportado = hoja.getCell(2, 2).value;
      expect(String(skuExportado)).toBe(json.body.filas[0][0]);
      expect(String(nombreExportado)).toBe(json.body.filas[0][1]);
    });
  });

  // =================================================================
  // Usuarios (RF-39 a RF-42)
  // =================================================================
  describe('Usuarios', () => {
    it('registra un usuario y lo lista con su rol', async () => {
      const cliente = await entrar();
      const correo = 'nuevo.' + Date.now() + '@prueba.local';

      const creado = await cliente
        .post('/api/v1/usuarios')
        .send({
          nombre: 'Usuario',
          apellidos: 'De Prueba',
          correo,
          contrasena: 'Inventario2026*',
          rolId: 3,
        })
        .expect(201);

      expect(creado.body.correo).toBe(correo);
      expect(creado.body.rol).toBe('OPERADOR');
      expect(creado.body.estado).toBe('ACTIVO');

      const listado = await cliente.get('/api/v1/usuarios?busqueda=' + correo).expect(200);
      expect(listado.body.total).toBe(1);

      // limpieza
      const vinculo = await vinculos.findOne({ where: { usuarioId: creado.body.id, negocioId: 1 } });
      await vinculos.delete({ id: vinculo!.id });
      await usuarios.delete({ id: creado.body.id });
    });

    it('no deja desactivar al ultimo administrador (RN-09)', async () => {
      const cliente = await entrar();
      const listado = await cliente.get('/api/v1/usuarios').expect(200);

      const administradores = listado.body.usuarios.filter(
        (u: any) => u.rol === 'ADMINISTRADOR' && u.estado === 'ACTIVO',
      );
      expect(administradores.length).toBeGreaterThanOrEqual(2);

      // se desactiva uno: se puede, todavia queda otro
      await cliente
        .patch('/api/v1/usuarios/' + administradores[0].id + '/estado')
        .send({ estado: 'INACTIVO' })
        .expect(200);

      // con el ultimo ya no se puede seguir
      const respuesta = await cliente
        .patch('/api/v1/usuarios/' + administradores[1].id + '/estado')
        .send({ estado: 'INACTIVO' });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');

      // se restaura para no dejar el negocio sin su administrador
      await cliente
        .patch('/api/v1/usuarios/' + administradores[0].id + '/estado')
        .send({ estado: 'ACTIVO' })
        .expect(200);
    });

    it('rechaza un correo repetido', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .post('/api/v1/usuarios')
        .send({
          nombre: 'Duplicado',
          apellidos: 'Prueba',
          correo: 'admin@elprogreso.co',
          contrasena: 'Inventario2026*',
          rolId: 3,
        });

      expect(respuesta.status).toBe(409);
    });

    it('un rol sin permiso de consulta no alcanza para ver los usuarios', async () => {
      const vendedor = await entrar('vendedor@elprogreso.co');
      const respuesta = await vendedor.get('/api/v1/usuarios');

      expect(respuesta.status).toBe(403);
      expect(respuesta.body.codigo).toBe('SIN_PERMISOS');
    });
  });

  // =================================================================
  // Roles y permisos (RF-43 a RF-46)
  // =================================================================
  describe('Roles y permisos', () => {
    it('lista los roles predeterminados y los del negocio (RF-43)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/roles').expect(200);

      expect(respuesta.body.total).toBeGreaterThanOrEqual(5);
      expect(respuesta.body.roles.every((r: any) => r.esPredeterminado)).toBe(true);
    });

    it('crea un rol personalizado y lo elimina si no tiene usuarios (RF-44, RN-32.3)', async () => {
      const cliente = await entrar();
      const nombre = 'Rol de prueba ' + Date.now();

      const creado = await cliente
        .post('/api/v1/roles')
        .send({ nombre, descripcion: 'Rol temporal de pruebas' })
        .expect(201);

      expect(creado.body.esPredeterminado).toBe(false);

      const eliminado = await cliente.delete('/api/v1/roles/' + creado.body.id).expect(200);
      expect(eliminado.body.mensaje).toContain('eliminado');
    });

    it('no deja eliminar un rol predeterminado (RF-46)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.delete('/api/v1/roles/1');

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    });

    it('exige consultar para conceder crear (RN-10)', async () => {
      const cliente = await entrar();
      const nombre = 'Rol sin consultar ' + Date.now();

      const creado = await cliente.post('/api/v1/roles').send({ nombre }).expect(201);

      const respuesta = await cliente
        .put('/api/v1/roles/' + creado.body.id + '/permisos')
        .send({ permisos: ['PRODUCTOS:CREAR'] });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');

      await cliente.delete('/api/v1/roles/' + creado.body.id).expect(200);
    });

    it('configura permisos validos y rechaza los que no existen', async () => {
      const cliente = await entrar();
      const nombre = 'Rol valido ' + Date.now();
      const creado = await cliente.post('/api/v1/roles').send({ nombre }).expect(201);

      const ok = await cliente
        .put('/api/v1/roles/' + creado.body.id + '/permisos')
        .send({ permisos: ['PRODUCTOS:CONSULTAR', 'PRODUCTOS:CREAR', 'INVENTARIO:CONSULTAR'] })
        .expect(200);

      expect(ok.body.permisos).toContain('PRODUCTOS:CREAR');
      expect(ok.body.permisos.length).toBe(3);

      const invalido = await cliente
        .put('/api/v1/roles/' + creado.body.id + '/permisos')
        .send({ permisos: ['INVENTARIO:EXPLOTAR'] });

      expect(invalido.status).toBe(400);

      await cliente.delete('/api/v1/roles/' + creado.body.id).expect(200);
    });
  });

  // =================================================================
  // Bitacora (RF-55, RNF-19)
  // =================================================================
  describe('Bitacora', () => {
    it('se puede consultar pero no modificar', async () => {
      const cliente = await entrar();
      const respuesta = await cliente.get('/api/v1/bitacora').expect(200);

      expect(typeof respuesta.body.total).toBe('number');
      expect(Array.isArray(respuesta.body.registros)).toBe(true);

      // no hay endpoint para escribir en la bitacora
      const escritura = await cliente.post('/api/v1/bitacora').send({ accion: 'X' });
      expect(escritura.status).toBe(404);
    });
  });
});
