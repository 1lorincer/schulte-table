import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, Max, Min, ValidateNested } from 'class-validator';

const HOUR_MS = 60 * 60 * 1000;

/** Клиент замеряет время через performance.now(), поэтому приходят дробные миллисекунды. */
const ToWholeMs = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'number' ? Math.round(value) : value));

export class TapDto {
  /** id ячейки (её позиция в сетке) */
  @IsInt()
  @Min(0)
  cellId!: number;

  /** миллисекунды от старта таблицы */
  @ToWholeMs()
  @IsInt()
  @Min(0)
  @Max(HOUR_MS)
  atMs!: number;
}

export class FinishGameDto {
  /** Замер клиента, мс. Сервер всё равно ограничивает его своими часами. */
  @ToWholeMs()
  @IsInt()
  @Min(0)
  @Max(HOUR_MS)
  durationMs!: number;

  @IsArray()
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => TapDto)
  taps!: TapDto[];
}
