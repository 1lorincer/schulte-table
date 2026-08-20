import { Controller, Delete, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import {
  DailyQueryDto,
  LeaderboardQueryDto,
  ProgressQueryDto,
  SessionsQueryDto,
  StatsFilterDto,
} from './dto/stats-query.dto';
import { StatsService } from './stats.service';

@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get('summary')
  summary(@CurrentUser() userId: string, @Query() query: StatsFilterDto) {
    return this.stats.summary(userId, query);
  }

  @Get('sessions')
  sessions(@CurrentUser() userId: string, @Query() query: SessionsQueryDto) {
    return this.stats.sessions(userId, query);
  }

  @Get('progress')
  progress(@CurrentUser() userId: string, @Query() query: ProgressQueryDto) {
    return this.stats.progress(userId, query);
  }

  @Get('daily')
  daily(@CurrentUser() userId: string, @Query() query: DailyQueryDto) {
    return this.stats.daily(userId, query);
  }

  @Get('leaderboard')
  leaderboard(@CurrentUser() userId: string, @Query() query: LeaderboardQueryDto) {
    return this.stats.leaderboard(userId, query);
  }

  @Delete()
  reset(@CurrentUser() userId: string) {
    return this.stats.reset(userId);
  }
}
