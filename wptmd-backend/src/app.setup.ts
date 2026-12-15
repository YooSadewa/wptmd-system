import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const corsOriginRaw = configService.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173';
  const corsOrigins = corsOriginRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(cookieParser());

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix('api/v1', {
    exclude: ['/'],
  });

  const uploadDir = resolve(configService.get<string>('UPLOAD_DIR') ?? './uploads');
  mkdirSync(uploadDir, { recursive: true });
  app.use(
    '/uploads',
    express.static(uploadDir, {
      dotfiles: 'ignore',
      index: false,
      maxAge: '1h',
    }),
  );
}
