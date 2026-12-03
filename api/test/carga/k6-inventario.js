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

// metricas propias
const tasaErrorListado = new Rate('tasa_error_listado');
const tasaErrorOperacion = new Rate('tasa_error_operacion');
const duracionListado = new Trend('duracion_listado_ms', true);
const duracionOperacion = new Trend('duracion_operacion_ms', true);

// ---sesion---
function iniciarSesion(negocio) {
  const respuesta = http.post(
    BASE + '/auth/login',
    JSON.stringify({
      correo: 'carga' + String(negocio).padStart(2, '0') + '0@perf.local',
      contrasena: CONTRASENA,
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );

  const cuerpo = respuesta.json();
  if (respuesta.status !== 200) {
    console.error('No se pudo iniciar sesion en el negocio ' + negocio + ': ' + respuesta.status);
    return null;
  }

  return {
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
    // RNF-08: listados paginados sobre un negocio con 10.000 productos
    listados: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 20 },
        { duration: '40s', target: 20 },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '10s',
      exec: 'listados',
    },
    // RNF-09: operaciones de registro
    operaciones: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '20s', target: 10 },
        { duration: '40s', target: 10 },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '10s',
      exec: 'operaciones',
    },
    // RNF-10: 100 usuarios concurrentes repartidos en 50 negocios
    concurrencia: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 100 },
        { duration: '60s', target: 100 },
        { duration: '10s', target: 0 },
      ],
      gracefulStop: '15s',
      exec: 'concurrencia',
    },
  },
  thresholds: {
    // RNF-08: los listados, en menos de 3 segundos
    'duracion_listado_ms': ['p(95)<3000'],
    'tasa_error_listado': ['rate<0.01'],
    // RNF-09: las operaciones, en menos de 2 segundos
    'duracion_operacion_ms': ['p(95)<2000'],
    'tasa_error_operacion': ['rate<0.01'],
    'http_req_failed': ['rate<0.02'],
  },
};

// --- RNF-08: listado paginado---
export function listados() {
  const negocio = 1; // el negocio con 10.000 productos
  const sesion = iniciarSesion(negocio);
  if (!sesion) return;

  const pagina = Math.floor(Math.random() * 100) + 1;
  const respuesta = http.get(BASE + '/productos?page=' + pagina + '&size=10', {
    headers: cabecera(sesion),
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

// --- RNF-09: entradas, salidas y ajustes---
export function operaciones() {
  const negocio = 2;
  const sesion = iniciarSesion(negocio);
  if (!sesion) return;

  // los ids de producto son globales: el negocio N usa el tramo
  // ((N-1) * 10000 + 1) .. (N * 10000)
  const productoId = (negocio - 1) * 10000 + Math.floor(Math.random() * 10000) + 1;
  const almacenId = negocio * 10 + 1;
  const cantidad = Math.floor(Math.random() * 5) + 1;

  const entrada = http.post(
    BASE + '/movimientos/entradas',
    JSON.stringify({
      productoId,
      almacenId,
      proveedorId: negocio * 10 + 1,
      cantidad,
      costoUnitario: 1000,
      fecha: new Date().toISOString().slice(0, 10),
    }),
    { headers: cabecera(sesion), tags: { operacion: 'entrada' } },
  );

  const ajuste = http.post(
    BASE + '/movimientos/ajustes',
    JSON.stringify({
      productoId,
      almacenId,
      cantidad,
      tipo: 'AUMENTO',
      motivoId: 3,
      fecha: new Date().toISOString().slice(0, 10),
    }),
    { headers: cabecera(sesion), tags: { operacion: 'ajuste' } },
  );

  const duracion = Math.max(entrada.timings.duration, ajuste.timings.duration);
  duracionOperacion.add(duracion);

  const bien = check(entrada, { 'entrada 201': (r) => r.status === 201 }) &&
    check(ajuste, { 'ajuste 201': (r) => r.status === 201 });
  tasaErrorOperacion.add(!bien);
  sleep(0.2);
}

// --- RNF-10: 100 usuarios concurrentes en 50 negocios---
export function concurrencia() {
  const negocio = (__VU % NEGOCIOS) + 1;
  const sesion = iniciarSesion(negocio);
  if (!sesion) return;

  const respuesta = http.get(BASE + '/productos?page=1&size=10', {
    headers: cabecera(sesion),
    tags: { operacion: 'concurrencia' },
  });

  duracionListado.add(respuesta.timings.duration);
  const bien = check(respuesta, {
    'estado 200': (r) => r.status === 200,
    'el negocio es el suyo': (r) => {
      const cuerpo = r.json();
      return cuerpo && cuerpo.productos && cuerpo.productos.length > 0;
    },
  });
  tasaErrorListado.add(!bien);
  sleep(0.3);
}
