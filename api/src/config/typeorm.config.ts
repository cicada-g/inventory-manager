import { TypeOrmModuleOptions } from '@nestjs/typeorm';

/**
 * Configuracion de TypeORM.
 *
 * synchronize va en false: el esquema lo gobierna
 * db/inventory_manager_schema.sql y las migraciones versionadas. TypeORM nunca
 * debe alterar las tablas por su cuenta en un entorno con datos.
 */
export function typeOrmOptions(): TypeOrmModuleOptions {
  return {
    type: 'mysql',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'inventory_manager',
    // Sin esta linea TypeORM intenta cargar el paquete 'mysql' (el antiguo) y
    // solo cae a 'mysql2' si la carga falla. En algunos entornos, como Jest,
    // la carga de un paquete ausente devuelve un objeto vacio en vez de fallar,
    // y la conexion se rompe con 'createPool is not a function'.
    connectorPackage: 'mysql2',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true',
    charset: 'utf8mb4',
    timezone: 'Z',
    extra: { connectionLimit: 10 },
  };
}
