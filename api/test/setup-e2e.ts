// Variables de entorno para las pruebas de extremo a extremo.
process.env.NODE_ENV = 'test';
process.env.DB_HOST = process.env.DB_HOST ?? '127.0.0.1';
process.env.DB_PORT = process.env.DB_PORT ?? '3306';
process.env.DB_NAME = process.env.DB_NAME ?? 'inventory_manager_test';
process.env.DB_USER = process.env.DB_USER ?? 'inventory_app';
process.env.DB_PASSWORD = process.env.DB_PASSWORD ?? 'CambiarEstaClave';
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ?? 'clave-de-pruebas-para-inventory-manager-1234567890';
process.env.SESSION_TTL_MINUTES = '30';
process.env.SESSION_TTL_REMEMBER_DAYS = '7';
process.env.MAX_LOGIN_ATTEMPTS = '5';
process.env.LOCK_MINUTES = '15';
process.env.BCRYPT_COST = '10';   // RNF-11 exige minimo 10; el coste se respeta tambien en pruebas
process.env.RATE_LIMIT_MAX = '1000';
process.env.COOKIE_SECURE = 'false';
process.env.APP_URL = 'http://localhost:8080';
process.env.DB_LOGGING = 'false';
