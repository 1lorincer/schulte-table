import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { Express } from 'express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';

/**
 * Обёртка для Vercel. Функция живёт между вызовами, пока контейнер тёплый,
 * поэтому приложение поднимается один раз и переиспользуется: холодный старт
 * платится только на первом запросе.
 *
 * app.init() вместо app.listen() — сокет открывает сама платформа,
 * нам нужен только express-обработчик внутри Nest.
 */
let app: Promise<Express> | undefined;

async function bootstrap(): Promise<Express> {
  const nest = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  configureApp(nest);
  await nest.init();
  return nest.getHttpAdapter().getInstance() as Express;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  app ??= bootstrap();
  const express = await app;
  express(req as never, res as never);
}
