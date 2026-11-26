import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule, ObserveInstrument } from './app.module.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableShutdownHooks();
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Set CORS_ORIGIN (comma-separated) in .env to restrict origins.
  const origins = config.get<string>('CORS_ORIGIN');
  app.enableCors(
    origins ? { origin: origins.split(',').map((o) => o.trim()) } : undefined,
  );

  await app.listen(Number(config.get('PORT')) || 3000);
}

bootstrap();
