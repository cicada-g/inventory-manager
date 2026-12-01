/**
 * Variables de entorno numericas y su valor por defecto.
 * ConfigService devuelve SIEMPRE cadenas: si no se convierten aqui, un
 * bcrypt.hash(password, '10') falla con 'Invalid salt' y una comparacion
 * contra una cadena se comporta por casualidad, no por diseno.
 */
const NUMERICAS: Record<string, number> = {
  PORT: 3000,
  DB_PORT: 3306,
  SESSION_TTL_MINUTES: 30,
  SESSION_TTL_REMEMBER_DAYS: 7,
  MAX_LOGIN_ATTEMPTS: 5,
  LOCK_MINUTES: 15,
  BCRYPT_COST: 12,
  RECUPERACION_MINUTOS: 30,
  RATE_LIMIT_MAX: 10,
  RATE_LIMIT_WINDOW_MS: 60000,
  SMTP_PORT: 587,
  MAX_UPLOAD_PRODUCTO_MB: 2,
  MAX_UPLOAD_LOGO_MB: 1,
  BACKUP_RETENTION_DAYS: 30,
};

/**
 * Validacion del entorno: si falta o es invalida una variable, la API no
 * arranca. Es preferible fallar al inicio que fallar en produccion a las
 * tres de la manana (RNF-17).
 *
 * Ademas convierte los valores numericos, de modo que el resto del codigo
 * los recibe como numeros y no como cadenas.
 */
export function validarEntorno(config: Record<string, unknown>): Record<string, unknown> {
  const errores: string[] = [];
  const resultado: Record<string, unknown> = { ...config };

  const exigir = (clave: string, minimo?: number): void => {
    const valor = config[clave];
    if (valor === undefined || valor === null || String(valor).trim() === '') {
      errores.push('falta la variable ' + clave);
      return;
    }
    const texto = String(valor);
    if (minimo !== undefined && texto.length < minimo) {
      errores.push(clave + ' debe tener al menos ' + minimo + ' caracteres');
    }
  };

  /** La variable debe existir, aunque su valor sea vacio (root local sin clave). */
  const exigirDefinida = (clave: string): void => {
    if (!(clave in config) || config[clave] === undefined || config[clave] === null) {
      errores.push('falta definir la variable ' + clave);
    }
  };

  const numerico = (clave: string, minimo: number): void => {
    const valor = config[clave];
    if (valor === undefined || valor === null || String(valor).trim() === '') {
      resultado[clave] = NUMERICAS[clave];
      return;
    }
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      errores.push(clave + ' debe ser un numero');
      resultado[clave] = NUMERICAS[clave];
      return;
    }
    if (numero < minimo) {
      errores.push(clave + ' debe ser mayor o igual a ' + minimo);
    }
    resultado[clave] = numero;
  };

  exigir('DB_HOST');
  exigir('DB_NAME');
  exigir('DB_USER');
  exigirDefinida('DB_PASSWORD');
  exigir('SESSION_SECRET', 32);

  numerico('PORT', 1);
  numerico('DB_PORT', 1);
  numerico('SESSION_TTL_MINUTES', 1);
  numerico('SESSION_TTL_REMEMBER_DAYS', 1);
  numerico('MAX_LOGIN_ATTEMPTS', 1);
  numerico('LOCK_MINUTES', 1);
  numerico('BCRYPT_COST', 10);
  numerico('RECUPERACION_MINUTOS', 1);
  numerico('RATE_LIMIT_MAX', 1);
  numerico('RATE_LIMIT_WINDOW_MS', 1000);
  numerico('SMTP_PORT', 1);

  if (errores.length > 0) {
    const detalle = errores.join(String.fromCharCode(10) + '- ');
    throw new Error(
      'Configuracion invalida. Corrija estas variables antes de iniciar:' +
        String.fromCharCode(10) +
        '- ' +
        detalle,
    );
  }

  return resultado;
}
