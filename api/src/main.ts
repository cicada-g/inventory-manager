import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { validationExceptionFactory } from './common/validation/exception-factory';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // detras de Nginx, req.ip debe ser la IP real del cliente (limite por IP)
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.use(helmet());
  app.use(cookieParser());

  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? true,
    credentials: true,
  });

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

  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Inventory Manager API')
      .setDescription(
        'API REST del sistema de gestion de inventarios multiempresa.' +
          String.fromCharCode(10) +
          'Version 1.0 · TdeA · Ingenieria de Software II.',
      )
      .setVersion('1.0')
      .addCookieAuth('im_session')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, documento);

  const puerto = Number(process.env.PORT ?? 3000);
  await app.listen(puerto, '0.0.0.0');
  new Logger('Bootstrap').log('Inventory Manager API escuchando en el puerto ' + puerto);
}

void bootstrap();
