import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { PrismaService } from '../prisma/prisma.service';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
  }
}

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? 'schulte_uid';
const COOKIE_DAYS = Number(process.env.SESSION_COOKIE_DAYS ?? 365);
const COOKIE_MAX_AGE = COOKIE_DAYS * 24 * 60 * 60 * 1000;

/**
 * Опознаёт посетителя по httpOnly-cookie. Если cookie нет или пользователь
 * из неё уже удалён — заводит нового анонима и обновляет cookie.
 */
@Injectable()
export class AnonUserMiddleware implements NestMiddleware {
  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const fromCookie = req.cookies?.[COOKIE_NAME] as string | undefined;

    let userId: string | undefined;

    if (fromCookie) {
      const existing = await this.prisma.user.findUnique({
        where: { id: fromCookie },
        select: { id: true },
      });
      if (existing) {
        userId = existing.id;
        await this.prisma.user.update({
          where: { id: userId },
          data: { lastSeenAt: new Date() },
        });
      }
    }

    if (!userId) {
      const created = await this.prisma.user.create({ select: { id: true }, data: {} });
      userId = created.id;
    }

    if (fromCookie !== userId) {
      res.cookie(COOKIE_NAME, userId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.COOKIE_SECURE === 'true',
        maxAge: COOKIE_MAX_AGE,
        path: '/',
      });
    }

    req.userId = userId;
    next();
  }
}
