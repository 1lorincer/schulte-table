import { GameMode } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_SIZE, MIN_SIZE } from '../grid.generator';

export class StartGameDto {
  @IsEnum(GameMode, { message: 'Режим должен быть одним из: CLASSIC, REVERSE, GORBOV, LETTERS' })
  mode!: GameMode;

  @IsInt()
  @Min(MIN_SIZE)
  @Max(MAX_SIZE)
  size!: number;

  /** Тренировка с фиксацией взгляда в центре таблицы */
  @IsOptional()
  @IsBoolean()
  fixation?: boolean;
}
