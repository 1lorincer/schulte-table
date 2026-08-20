import { createParamDecorator, ExecutionContext, InternalServerErrorException } from '@nestjs/common';
import { Request } from 'express';

/** Достаёт id анонимного пользователя, положенный AnonUserMiddleware. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  if (!request.userId) {
    throw new InternalServerErrorException('Анонимная сессия не инициализирована');
  }
  return request.userId;
});
