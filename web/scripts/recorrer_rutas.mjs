// =============================================================================
// Inventory Manager · recorrido de todas las rutas con un navegador real
// =============================================================================
// Inicia sesion, visita cada ruta y comprueba que renderiza con datos, sin
// errores de consola. Deja capturas en web/capturas/.
//
//   node scripts/recorrer_rutas.mjs [http://localhost:4173]
// =============================================================================
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const BASE = process.argv[2] ?? 'http://localhost:4173';
const CAPTURAS = 'capturas';
const CORREO = 'admin@elprogreso.co';
const CLAVE = 'Inventario2026*';

const RUTAS = [
  ['/dashboard', 'Tablero'],
  ['/productos', 'Productos'],
  ['/productos/nuevo', 'Registrar producto'],
  ['/productos/1', 'Detalle de producto'],
  ['/productos/1/editar', 'Editar producto'],
  ['/categorias', 'Categorias'],
  ['/categorias/nueva', 'Registrar categoria'],
  ['/categorias/1/editar', 'Editar categoria'],
  ['/proveedores', 'Proveedores'],
  ['/proveedores/nuevo', 'Registrar proveedor'],
  ['/proveedores/1', 'Detalle de proveedor'],
  ['/almacenes', 'Almacenes'],
  ['/almacenes/nuevo', 'Registrar almacen'],
  ['/almacenes/1', 'Detalle de almacen'],
  ['/inventario', 'Inventario'],
  ['/inventario/ajuste', 'Ajustar inventario'],
  ['/inventario/1', 'Inventario por producto'],
  ['/movimientos', 'Movimientos'],
  ['/movimientos/entrada', 'Registrar entrada'],
  ['/movimientos/salida', 'Registrar salida'],
  ['/movimientos/ajuste', 'Registrar ajuste'],
  ['/movimientos/1', 'Detalle de movimiento'],
  ['/usuarios', 'Usuarios'],
  ['/usuarios/nuevo', 'Registrar usuario'],
  ['/usuarios/1', 'Detalle de usuario'],
  ['/usuarios/1/editar', 'Editar usuario'],
  ['/roles', 'Roles'],
  ['/roles/nuevo', 'Crear rol'],
  ['/roles/1', 'Detalle de rol'],
  ['/roles/1/permisos', 'Permisos del rol'],
  ['/reportes', 'Reportes'],
  ['/configuracion', 'Configuracion'],
  ['/perfil', 'Mi perfil'],
];

mkdirSync(CAPTURAS, { recursive: true });

const navegador = await chromium.launch({ args: ['--no-sandbox'] });
const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
const pagina = await contexto.newPage();

const errores = [];
pagina.on('console', (mensaje) => {
  if (mensaje.type() === 'error') {
    errores.push('console: ' + mensaje.text().slice(0, 200));
  }
});
pagina.on('pageerror', (error) => errores.push('pageerror: ' + error.message.slice(0, 200)));

// --- inicio de sesion ---
await pagina.goto(BASE + '/login', { waitUntil: 'networkidle' });
await pagina.fill('#correo', CORREO);
await pagina.fill('#contrasena', CLAVE);
await pagina.click('button[type=submit]');
await pagina.waitForURL('**/dashboard', { timeout: 20000 });
console.log('Sesion iniciada correctamente');

// --- recorrido ---
const resultados = [];
for (const [ruta, nombre] of RUTAS) {
  errores.length = 0;
  let estado = 'OK';
  let detalle = '';

  try {
    await pagina.goto(BASE + ruta, { waitUntil: 'networkidle', timeout: 25000 });
    await pagina.waitForTimeout(350);

    const alerta = await pagina.locator('.alert.err').count();
    const filas = await pagina.locator('table tbody tr').count();
    // los campos no tienen que estar dentro de un <form>: la matriz de
    // permisos usa casillas sueltas
    const campos = await pagina.locator('input, select, textarea').count();
    // las fichas de detalle usan listas de definicion, no tablas
    const definiciones = await pagina.locator('dl.info dt').count();
    const titulo = await pagina.locator('h1').first().textContent();

    if (alerta > 0) {
      estado = 'ERROR EN PANTALLA';
      detalle = (await pagina.locator('.alert.err').first().textContent())?.slice(0, 120) ?? '';
    } else if (errores.length > 0) {
      estado = 'ERROR DE CONSOLA';
      detalle = errores[0];
    } else if (filas === 0 && campos === 0 && definiciones === 0) {
      estado = 'SIN DATOS';
      detalle = 'ni filas, ni campos, ni datos';
    }

    if (filas > 0) detalle = (detalle ? detalle + ' · ' : '') + filas + ' fila(s)';
    if (campos > 0) detalle = (detalle ? detalle + ' · ' : '') + campos + ' campo(s)';
    if (definiciones > 0) detalle = (detalle ? detalle + ' · ' : '') + definiciones + ' dato(s)';
    if (!detalle) detalle = (titulo ?? '').slice(0, 60);

    await pagina.screenshot({
      path: CAPTURAS + '/' + ruta.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') + '.png',
      fullPage: false,
    });
  } catch (fallo) {
    estado = 'FALLO DE NAVEGACION';
    detalle = String(fallo).slice(0, 140);
  }

  resultados.push({ ruta, nombre, estado, detalle });
  console.log((estado === 'OK' ? '  OK  ' : ' FALLA') + ' ' + ruta.padEnd(28) + ' · ' + detalle);
}

// --- vista movil (RNF-06: 360 px) ---
await pagina.setViewportSize({ width: 360, height: 740 });
await pagina.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
await pagina.waitForTimeout(400);
await pagina.screenshot({ path: CAPTURAS + '/_movil_360_dashboard.png', fullPage: false });
const desborde = await pagina.evaluate(() =>
  document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
);
console.log('Movil 360px · desborde horizontal: ' + (desborde ? 'SI (revisar)' : 'no'));

await navegador.close();

const fallidas = resultados.filter((r) => r.estado !== 'OK');
console.log('');
console.log('Rutas recorridas: ' + resultados.length + ' · correctas: ' + (resultados.length - fallidas.length) + ' · con problemas: ' + fallidas.length);
if (fallidas.length > 0) {
  console.log('');
  for (const fallo of fallidas) {
    console.log('  ' + fallo.ruta + ' -> ' + fallo.estado + ': ' + fallo.detalle);
  }
  process.exit(1);
}
