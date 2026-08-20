import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import { FinishGameDto } from './dto/finish-game.dto';
import { StartGameDto } from './dto/start-game.dto';
import { GameService } from './game.service';

@Controller('games')
export class GameController {
  constructor(private readonly games: GameService) {}

  /** Справочник режимов для экрана настроек */
  @Get('catalog')
  catalog() {
    return this.games.catalog();
  }

  /** Старт: сервер генерирует сетку и запоминает время начала */
  @Post()
  start(@CurrentUser() userId: string, @Body() dto: StartGameDto) {
    return this.games.start(userId, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.games.findOne(userId, id);
  }

  /** Финиш: клиент шлёт нажатия, сервер сам считает точность и время */
  @Post(':id/finish')
  finish(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinishGameDto,
  ) {
    return this.games.finish(userId, id, dto);
  }

  @Post(':id/abandon')
  abandon(@CurrentUser() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.games.abandon(userId, id);
  }
}
