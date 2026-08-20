import { GameMode } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_SIZE, MIN_SIZE } from '../../game/grid.generator';

export class StatsFilterDto {
  @IsOptional()
  @IsEnum(GameMode)
  mode?: GameMode;

  @IsOptional()
  @IsInt()
  @Min(MIN_SIZE)
  @Max(MAX_SIZE)
  size?: number;
}

export class SessionsQueryDto extends StatsFilterDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  offset?: number;
}

export class ProgressQueryDto extends StatsFilterDto {
  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(200)
  limit?: number;
}

export class DailyQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  days?: number;
}

export class LeaderboardQueryDto {
  @IsEnum(GameMode)
  mode!: GameMode;

  @IsInt()
  @Min(MIN_SIZE)
  @Max(MAX_SIZE)
  size!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
