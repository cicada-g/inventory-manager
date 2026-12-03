// =============================================================================
// Inventory Manager · pruebas de carga (k6)
// =============================================================================
// Verifica los tres requisitos no funcionales de rendimiento:
//
//   RNF-08 · los listados paginados cargan en menos de 3 segundos con hasta
//            10.000 productos por negocio.
//   RNF-09 · las operaciones de registro (entradas, salidas y ajustes) se
//            completan en menos de 2 segundos.
//   RNF-10 · el sistema soporta 50 negocios y 100 usuarios concurrentes sin
//            superar los tiempos de RNF-08 y RNF-09.
//
// La sesion se abre UNA vez por negocio en setup(): un usuario real no inicia
// sesion en cada peticion, y el login (bcrypt) satura la CPU si se repite en
// cada iteracion.
//
// Uso:
//   k6 run --summary-export=resultados.json \
//       -e BASE=http://127.0.0.1:3000/api/v1 \
//       -e CONTRASENA='PerfCarga2026*' \
//       api/test/carga/k6-inventario.js
// =============================================================================
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE = __ENV.BASE || 'http://127.0.0.1:3000/api/v1';
const CONTRASENA = __ENV.CONTRASENA || 'PerfCarga2026*';
const NEGOCIOS = Number(__ENV.NEGOCIOS || 50);
const PRODUCTOS_POR_NEGOCIO = Number(__ENV.PRODUCTOS || 10000);

// La carga se puede escalar para medir la capacidad en distintos equipos.
const VUS_LISTADOS = Number(__ENV.VUS_LISTADOS || 20);
const VUS_OPERACIONES = Number(__ENV.VUS_OPERACIONES || 10);
const VUS_CONCURRENCIA = Number(__ENV.VUS_CONCURRENCIA || 100);
const DURACION = __ENV.DURACION || '40s';

const tasaErrorListado = new Rate('tasa_error_listado');
const tasaErrorOperacion = new Rate('tasa_error_operacion');
const duracionListado = new Trend('duracion_listado_ms', true);
const duracionOperacion = new Trend('duracion_operacion_ms', true);

function iniciarSesion(negocio) {
  const respuesta = http.post(
    BASE + '/auth/login',
    JSON.stringify({
      correo: 'carga' + String(negocio).padStart(2, '0') + '0@perf.local',
      contrasena: CONTRASENA,
    }),
    { headers: { 'Content-Type': 'application/json' }, tags: { operacion: 'login' } },
  );

  if (respuesta.status !== 200) {
    console.error('No se pudo iniciar sesion en el negocio ' + negocio + ': ' + respuesta.status);
    return null;
  }

  const cuerpo = respuesta.json();
  return {
    negocio: negocio,
    id: cuerpo.usuario.id,
    negocioId: cuerpo.negocioActivo.id,
    cookie: respuesta.headers['Set-Cookie'],
  };
}

function cabeceras(sesion) {
  return {
    'Content-Type': 'application/json',
    Cookie: sesion.cookie,
  };
}

export const options = {
  scenarios: {
    listados: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: VUS_LISTADOS },
        { duration: DURACION, target: VUS_LISTADOS },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '10s',
      exec: 'listados',
    },
    operaciones: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: VUS_OPERACIONES },
        { duration: DURACION, target: VUS_OPERACIONES },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '10s',
      exec: 'operaciones',
    },
    concurrencia: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: VUS_CONCURRENCIA },
        { duration: DURACION, target: VUS_CONCURRENCIA },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '15s',
      exec: 'concurrencia',
    },
  },
  thresholds: {
    'duracion_listado_ms': ['p(95)<3000'],
    'tasa_error_listado': ['rate<0.01'],
    'duracion_operacion_ms': ['p(95)<2000'],
    'tasa_error_operacion': ['rate<0.01'],
    'http_req_failed': ['rate<0.02'],
  },
};

/** Una sesion por negocio, abierta una sola vez. */
export function setup() {
  const sesiones = [];
  for (let n = 1; n <= NEGOCIOS; n += 1) {
    const sesion = iniciarSesion(n);
    if (sesion) {
      sesiones.push(sesion);
    }
  }
  if (sesiones.length === 0) {
    throw new Error('No se pudo iniciar sesion en ningun negocio');
  }
  console.log('Sesiones abiertas: ' + sesiones.length);
  return { sesiones };
}

/** RNF-08: listado paginado sobre un negocio con 10.000 productos. */
export function listados(datos) {
  const sesion = datos.sesiones[0];
  const pagina = Math.floor(Math.random() * PRODUCTOS_POR_NEGOCIO / 10) + 1;

  const respuesta = http.get(BASE + '/productos?page=' + pagina + '&size=10', {
    headers: cabeceras(sesion),
    tags: { operacion: 'listado' },
  });

  duracionListado.add(respuesta.timings.duration);
  const bien = check(respuesta, {
    'estado 200': (r) => r.status === 200,
    'devuelve 10 productos': (r) => {
      const cuerpo = r.json();
      return cuerpo && cuerpo.productos && cuerpo.productos.length === 10;
    },
  });
  tasaErrorListado.add(!bien);
  sleep(0.2);
}

/** RNF-09: entradas y ajustes. */
export function operaciones(datos) {
  const sesion = datos.sesiones[1] ?? datos.sesiones[0];
  const negocio = sesion.negocio;

  // los ids de producto son globales: el negocio N usa el tramo
  // ((N-1) * PRODUCTOS_POR_NEGOCIO + 1) .. (N * PRODUCTOS_POR_NEGOCIO)
  const productoId =
    (negocio - 1) * PRODUCTOS_POR_NEGOCIO + Math.floor(Math.random() * PRODUCTOS_POR_NEGOCIO) + 1;
  const almacenId = negocio * 10 + 1;
  const cantidad = Math.floor(Math.random() * 5) + 1;
  // la API valida la fecha de Colombia (UTC-5), no la del servidor en UTC
  const fecha = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const entrada = http.post(
    BASE + '/movimientos/entradas',
    JSON.stringify({
      productoId,
      almacenId,
      proveedorId: negocio * 10 + 1,
      cantidad,
      costoUnitario: 1000,
      fecha,
    }),
    { headers: cabeceras(sesion), tags: { operacion: 'entrada' } },
  );

  const ajuste = http.post(
    BASE + '/movimientos/ajustes',
    JSON.stringify({
      productoId,
      almacenId,
      cantidad,
      tipo: 'AUMENTO',
      motivoId: 3,
      fecha,
    }),
    { headers: cabeceras(sesion), tags: { operacion: 'ajuste' } },
  );

  duracionOperacion.add(Math.max(entrada.timings.duration, ajuste.timings.duration));

  const bien =
    check(entrada, { 'entrada 201': (r) => r.status === 201 }) &&
    check(ajuste, { 'ajuste 201': (r) => r.status === 201 });
  tasaErrorOperacion.add(!bien);
  sleep(0.2);
}

/** RNF-10: 100 usuarios concurrentes repartidos en 50 negocios. */
export function concurrencia(datos) {
  const sesion = datos.sesiones[(__VU - 1) % datos.sesiones.length];

  const respuesta = http.get(BASE + '/productos?page=1&size=10', {
    headers: cabeceras(sesion),
    tags: { operacion: 'concurrencia' },
  });

  duracionListado.add(respuesta.timings.duration);
  const bien = check(respuesta, {
    'estado 200': (r) => r.status === 200,
    'devuelve productos': (r) => {
      const cuerpo = r.json();
      return cuerpo && cuerpo.productos && cuerpo.productos.length > 0;
    },
  });
  tasaErrorListado.add(!bien);
  sleep(0.3);
}
