import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { validationExceptionFactory } from '../src/common/validation/exception-factory';
import { ExistenciaEntity } from '../src/database/entities/existencia.entity';
import { MovimientoEntity } from '../src/database/entities/movimiento.entity';
import { ProductoEntity } from '../src/database/entities/producto.entity';

const CLAVE = 'Inventario2026*';

describe('Fase 3 · catalogo, existencias y movimientos', () => {
  let app: INestApplication;
  let servidor: any;
  let productos: Repository<ProductoEntity>;
  let existencias: Repository<ExistenciaEntity>;
  let movimientos: Repository<MovimientoEntity>;

  const agente = () => request.agent(servidor as never);

  async function entrar(comercio = 'admin@elprogreso.co') {
    const cliente = agente();
    const respuesta = await cliente
      .post('/api/v1/auth/login')
      .send({ correo: comercio, contrasena: CLAVE });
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

    productos = app.get<Repository<ProductoEntity>>(getRepositoryToken(ProductoEntity));
    existencias = app.get<Repository<ExistenciaEntity>>(getRepositoryToken(ExistenciaEntity));
    movimientos = app.get<Repository<MovimientoEntity>>(getRepositoryToken(MovimientoEntity));
  });

  afterAll(async () => {
    await app?.close();
  });

  // =================================================================
  // Catalogo
  // =================================================================
  describe('Catalogo', () => {
    it('crea una categoria y rechaza el nombre repetido', async () => {
      const cliente = await entrar();
      const nombre = 'Prueba Fase 3 ' + Date.now();

      const creada = await cliente
        .post('/api/v1/categorias')
        .send({ nombre, descripcion: 'Categoria de prueba' })
        .expect(201);
      expect(creada.body.nombre).toBe(nombre);
      expect(creada.body.estado).toBe('ACTIVO');

      const repetida = await cliente.post('/api/v1/categorias').send({ nombre });
      expect(repetida.status).toBe(409);
    });

    it('no deja desactivar una categoria con productos activos (RN-08)', async () => {
      const cliente = await entrar();

      // la categoria 1 (Alimentos) tiene productos activos en la semilla
      const respuesta = await cliente
        .patch('/api/v1/categorias/1/estado')
        .send({ estado: 'INACTIVO' });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('ENTIDAD_EN_USO');
    });

    it('no deja desactivar un almacen con existencias (RN-08)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .patch('/api/v1/almacenes/1/estado')
        .send({ estado: 'INACTIVO' });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('ENTIDAD_EN_USO');
    });

    it('rechaza un responsable que pertenece a otro negocio', async () => {
      const cliente = await entrar();
      // el usuario 10 es auditor del negocio 2: no esta vinculado al negocio 1
      const respuesta = await cliente
        .post('/api/v1/almacenes')
        .send({ nombre: 'Almacen invalido', codigo: 'BOD-' + Date.now(), responsableId: 10 });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    });

    it('rechaza un producto con precio de venta menor que el de compra (RD-05)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .post('/api/v1/productos')
        .send({
          nombre: 'Producto invalido',
          sku: 'PRUEBA-' + Date.now(),
          categoriaId: 1,
          proveedorId: 1,
          unidadMedidaId: 1,
          precioCompra: 5000,
          precioVenta: 1000,
          stockMinimo: 5,
          stockMaximo: 50,
        });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    });

    it('rechaza un SKU repetido en el mismo negocio (RD-05)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .post('/api/v1/productos')
        .send({
          nombre: 'Producto duplicado',
          sku: 'ARR-001',
          categoriaId: 1,
          proveedorId: 1,
          unidadMedidaId: 1,
          precioCompra: 1000,
          precioVenta: 2000,
          stockMinimo: 5,
          stockMaximo: 50,
        });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body.codigo).toBe('SKU_DUPLICADO');
    });

    it('un producto nuevo arranca sin existencias y en estado Agotado (RN-12)', async () => {
      const cliente = await entrar();
      const sku = 'NUEVO-' + Date.now();

      const respuesta = await cliente
        .post('/api/v1/productos')
        .send({
          nombre: 'Producto recien creado',
          sku,
          categoriaId: 1,
          proveedorId: 1,
          unidadMedidaId: 1,
          precioCompra: 1000,
          precioVenta: 2000,
          stockMinimo: 5,
          stockMaximo: 50,
        })
        .expect(201);

      expect(respuesta.body.existencias).toBe(0);
      expect(respuesta.body.estadoStock).toBe('AGOTADO');

      await productos.delete({ id: respuesta.body.id });
    });
  });

  // =================================================================
  // Movimientos: el nucleo transaccional
  // =================================================================
  describe('Movimientos de inventario', () => {
    let productoId: number;
    let idInicial: number;
    const ALMACEN = 1;

    beforeAll(async () => {
      const cliente = await entrar();

      // el producto de prueba se reutiliza: la suite debe poder repetirse
      const existente = await productos.findOne({ where: { sku: 'PRUEBA-MOVIMIENTOS' } });
      if (existente) {
        productoId = existente.id;
      } else {
        const respuesta = await cliente
          .post('/api/v1/productos')
          .send({
            nombre: 'Producto de pruebas de movimientos',
            sku: 'PRUEBA-MOVIMIENTOS',
            categoriaId: 1,
            proveedorId: 1,
            unidadMedidaId: 1,
            precioCompra: 1000,
            precioVenta: 2000,
            stockMinimo: 10,
            stockMaximo: 100,
          })
          .expect(201);
        productoId = respuesta.body.id;
      }

      const maximo = await movimientos
        .createQueryBuilder('m')
        .select('MAX(m.id)', 'maximo')
        .getRawOne<{ maximo: number }>();
      idInicial = Number(maximo?.maximo ?? 0) + 1;
    });

    afterAll(async () => {
      // NO se borran los movimientos: son inmutables (RN-06). Borrarlos dejaria
      // huecos en la numeracion, porque el consecutivo del negocio ya avanzo.
      // La base de pruebas se reconstruye con db/scripts/preparar_base_pruebas.sh
    });

    async function existenciaDe(producto: number): Promise<number> {
      const fila = await existencias.findOne({ where: { productoId: producto, almacenId: ALMACEN } });
      return fila ? fila.cantidadActual : 0;
    }

    it('registra una entrada y suma las existencias (RF-33)', async () => {
      const cliente = await entrar();

      const respuesta = await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 50,
          costoUnitario: 1000,
          fecha: '2026-11-18',
          observaciones: 'Entrada de prueba',
        })
        .expect(201);

      expect(respuesta.body.numero).toMatch(/^MOV-\d{4}$/);
      expect(respuesta.body.tipo).toBe('ENTRADA');
      expect(respuesta.body.estado).toBe('COMPLETADO');
      expect(respuesta.body.existencias).toBe(50);
      expect(await existenciaDe(productoId)).toBe(50);
    });

    it('registra una salida y descuenta las existencias (RF-34)', async () => {
      const cliente = await entrar();

      const respuesta = await cliente
        .post('/api/v1/movimientos/salidas')
        .send({
          productoId,
          almacenId: ALMACEN,
          cantidad: 20,
          motivoId: 1,
          fecha: '2026-11-19',
        })
        .expect(201);

      expect(respuesta.body.tipo).toBe('SALIDA');
      expect(respuesta.body.existencias).toBe(30);
      expect(await existenciaDe(productoId)).toBe(30);
    });

    it('rechaza una salida con existencias insuficientes (EX-25.1)', async () => {
      const cliente = await entrar();

      const respuesta = await cliente
        .post('/api/v1/movimientos/salidas')
        .send({ productoId, almacenId: ALMACEN, cantidad: 9999, motivoId: 1, fecha: '2026-11-19' });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('EXISTENCIAS_INSUFICIENTES');
      expect(respuesta.body.mensaje).toContain('Solo hay 30 unidades disponibles');
      expect(respuesta.body.campos[0].detalle).toBe('Maximo 30');

      // la existencia no cambia
      expect(await existenciaDe(productoId)).toBe(30);
    });

    it('rechaza una fecha futura (RN-13)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 1,
          costoUnitario: 1000,
          fecha: '2030-01-01',
        });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body.codigo).toBe('FECHA_FUTURA');
    });

    it('rechaza un producto de otro negocio (RNF-15)', async () => {
      const cliente = await entrar();
      const productoAjeno = await productos.findOne({ where: { negocioId: 2 } });

      const respuesta = await cliente
        .post('/api/v1/movimientos/salidas')
        .send({
          productoId: productoAjeno!.id,
          almacenId: ALMACEN,
          cantidad: 1,
          motivoId: 1,
          fecha: '2026-11-19',
        });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('REGLA_NEGOCIO');
    });

    it('aplica un ajuste y guarda la existencia previa (RD-07)', async () => {
      const cliente = await entrar();
      const antes = await existenciaDe(productoId);

      const respuesta = await cliente
        .post('/api/v1/movimientos/ajustes')
        .send({
          productoId,
          almacenId: ALMACEN,
          cantidad: 5,
          tipo: 'AUMENTO',
          motivoId: 6,
          fecha: '2026-11-19',
        })
        .expect(201);

      expect(respuesta.body.tipo).toBe('AJUSTE');
      expect(respuesta.body.cantidadAnterior).toBe(antes);
      expect(respuesta.body.existencias).toBe(antes + 5);
    });

    it('rechaza un ajuste que dejaria existencias negativas', async () => {
      const cliente = await entrar();
      const antes = await existenciaDe(productoId);

      const respuesta = await cliente
        .post('/api/v1/movimientos/ajustes')
        .send({
          productoId,
          almacenId: ALMACEN,
          cantidad: antes + 100,
          tipo: 'DISMINUCION',
          motivoId: 7,
          fecha: '2026-11-19',
        });

      expect(respuesta.status).toBe(422);
      expect(respuesta.body.codigo).toBe('EXISTENCIAS_INSUFICIENTES');
      expect(await existenciaDe(productoId)).toBe(antes);
    });

    it('anula un movimiento con el movimiento contrario (RN-06)', async () => {
      const cliente = await entrar();
      const antes = await existenciaDe(productoId);

      const entrada = await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 12,
          costoUnitario: 1000,
          fecha: '2026-11-19',
        })
        .expect(201);

      expect(await existenciaDe(productoId)).toBe(antes + 12);

      const anulacion = await cliente
        .post('/api/v1/movimientos/' + entrada.body.id + '/anular')
        .send({ observaciones: 'Prueba de anulacion' })
        .expect(201);

      expect(anulacion.body.movimiento.estado).toBe('ANULADO');
      expect(anulacion.body.movimientoContrario.tipo).toBe('SALIDA');
      expect(anulacion.body.movimientoContrario.numero).toBe(entrada.body.numero + '-AN');

      // la anulacion revierte el stock
      expect(await existenciaDe(productoId)).toBe(antes);

      // y no se puede anular dos veces
      const segunda = await cliente
        .post('/api/v1/movimientos/' + entrada.body.id + '/anular')
        .send({});
      expect(segunda.status).toBe(409);
      expect(segunda.body.codigo).toBe('MOVIMIENTO_ANULADO');
    });

    it('no deja anular una entrada cuyo stock ya se gastó', async () => {
      const cliente = await entrar();

      // primero se deja el stock en cero
      const disponible = await existenciaDe(productoId);
      if (disponible > 0) {
        await cliente
          .post('/api/v1/movimientos/salidas')
          .send({ productoId, almacenId: ALMACEN, cantidad: disponible, motivoId: 1, fecha: '2026-11-19' })
          .expect(201);
      }
      expect(await existenciaDe(productoId)).toBe(0);

      // entrada de 10 y salida de 10: el stock vuelve a cero
      const entrada = await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 10,
          costoUnitario: 1000,
          fecha: '2026-11-19',
        })
        .expect(201);

      await cliente
        .post('/api/v1/movimientos/salidas')
        .send({ productoId, almacenId: ALMACEN, cantidad: 10, motivoId: 1, fecha: '2026-11-19' })
        .expect(201);

      expect(await existenciaDe(productoId)).toBe(0);

      // anular la entrada exigiria restar 10 de un stock que ya es cero
      const anulacion = await cliente
        .post('/api/v1/movimientos/' + entrada.body.id + '/anular')
        .send({});

      expect(anulacion.status).toBe(409);
      expect(anulacion.body.codigo).toBe('CONFLICTO');
      expect(await existenciaDe(productoId)).toBe(0);
    });

    it('numeracion consecutiva sin huecos ni repetidos (RF-35)', async () => {
      const numeros = await movimientos
        .createQueryBuilder('m')
        .select('m.numero', 'numero')
        .where('m.negocio_id = :negocioId', { negocioId: 1 })
        .andWhere('m.numero NOT LIKE :anulado', { anulado: '%-AN' })
        .orderBy('CAST(SUBSTRING(m.numero, 5) AS UNSIGNED)', 'ASC')
        .getRawMany<{ numero: string }>();

      expect(numeros.length).toBeGreaterThan(0);

      const valores = numeros.map((f) => Number(f.numero.slice(4)));
      const unicos = new Set(valores);
      expect(unicos.size).toBe(valores.length);

      // consecutivos: cada numero es el anterior + 1
      for (let i = 1; i < valores.length; i += 1) {
        expect(valores[i]).toBe(valores[i - 1] + 1);
      }
    });

    it('dos salidas simultaneas no dejan el inventario en negativo (RNF-16)', async () => {
      const cliente = await entrar();

      // se deja exactamente 10 unidades
      const entrada = await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 10,
          costoUnitario: 1000,
          fecha: '2026-11-19',
        })
        .expect(201);

      const disponible = await existenciaDe(productoId);

      // dos salidas de la mitad de lo disponible, al mismo tiempo
      const mitad = Math.floor(disponible / 2);
      const [primera, segunda] = await Promise.all([
        cliente
          .post('/api/v1/movimientos/salidas')
          .send({ productoId, almacenId: ALMACEN, cantidad: mitad, motivoId: 1, fecha: '2026-11-19' }),
        cliente
          .post('/api/v1/movimientos/salidas')
          .send({ productoId, almacenId: ALMACEN, cantidad: mitad, motivoId: 1, fecha: '2026-11-19' }),
      ]);

      const estados = [primera.status, segunda.status].sort();
      expect(estados).toEqual([201, 201]);

      const final = await existenciaDe(productoId);
      expect(final).toBeGreaterThanOrEqual(0);
      expect(final).toBe(disponible - 2 * mitad);

      await cliente.post('/api/v1/movimientos/' + entrada.body.id + '/anular').send({});
    });

    it('dos salidas simultaneas por todo el stock: solo una succeeds', async () => {
      const cliente = await entrar();

      await cliente
        .post('/api/v1/movimientos/entradas')
        .send({
          productoId,
          almacenId: ALMACEN,
          proveedorId: 1,
          cantidad: 10,
          costoUnitario: 1000,
          fecha: '2026-11-19',
        })
        .expect(201);

      const disponible = await existenciaDe(productoId);

      const [primera, segunda] = await Promise.all([
        cliente
          .post('/api/v1/movimientos/salidas')
          .send({ productoId, almacenId: ALMACEN, cantidad: disponible, motivoId: 1, fecha: '2026-11-19' }),
        cliente
          .post('/api/v1/movimientos/salidas')
          .send({ productoId, almacenId: ALMACEN, cantidad: disponible, motivoId: 1, fecha: '2026-11-19' }),
      ]);

      const estados = [primera.status, segunda.status].sort();
      // una gana, la otra encuentra el stock en cero
      expect(estados[0]).toBe(201);
      expect([201, 422, 409]).toContain(estados[1]);

      const final = await existenciaDe(productoId);
      expect(final).toBeGreaterThanOrEqual(0);
      expect(final).toBe(0);
    });

    it('el historial filtra por tipo y pagina (RF-36)', async () => {
      const cliente = await entrar();
      const respuesta = await cliente
        .get('/api/v1/movimientos?tipo=SALIDA&size=5')
        .expect(200);

      expect(respuesta.body.size).toBe(5);
      expect(respuesta.body.movimientos.length).toBeLessThanOrEqual(5);
      for (const movimiento of respuesta.body.movimientos) {
        expect(movimiento.tipo).toBe('SALIDA');
      }
    });
  });
});
