/**
 * Validacion del entorno: si falta o es invalida una variable, la API no
 * arranca. Es preferible fallar al inicio que fallar en produccion a las
 * tres de la manana (RNF-17).
 */
export function validarEntorno(config: Record<string, unknown>): Record<string, unknown> {
  const errores: string[] = [];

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

  const numerico = (clave: string, defecto: number, minimo: number): void => {
    const valor = config[clave];
    if (valor === undefined || valor === null || String(valor).trim() === '') {
      return;
    }
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      errores.push(clave + ' debe ser un numero');
      return;
    }
    if (numero < minimo) {
      errores.push(clave + ' debe ser mayor o igual a ' + minimo);
    }
  };

  exigir('DB_HOST');
  exigir('DB_NAME');
  exigir('DB_USER');
  exigirDefinida('DB_PASSWORD');
  exigir('SESSION_SECRET', 32);

  numerico('PORT', 3000, 1);
  numerico('DB_PORT', 3306, 1);
  numerico('SESSION_TTL_MINUTES', 30, 1);
  numerico('SESSION_TTL_REMEMBER_DAYS', 7, 1);
  numerico('MAX_LOGIN_ATTEMPTS', 5, 1);
  numerico('LOCK_MINUTES', 15, 1);
  numerico('BCRYPT_COST', 12, 10);
  numerico('RECUPERACION_MINUTOS', 30, 1);
  numerico('RATE_LIMIT_MAX', 10, 1);

  if (errores.length > 0) {
    const detalle = errores.join(String.fromCharCode(10) + '- ');
    throw new Error(
      'Configuracion invalida. Corrija estas variables antes de iniciar:' +
        String.fromCharCode(10) +
        '- ' +
        detalle,
    );
  }

  return config;
}
