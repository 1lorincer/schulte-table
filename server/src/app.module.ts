import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AnonUserMiddleware } from './common/anon-user.middleware';
import { GameModule } from './game/game.module';
import { PrismaModule } from './prisma/prisma.module';
import { StatsModule } from './stats/stats.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    UsersModule,
    GameModule,
    StatsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Каждый запрос получает анонимного пользователя из cookie (или заводит нового)
    consumer.apply(AnonUserMiddleware).forRoutes('*path');
  }
}
