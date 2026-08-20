import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GameMode, GameSession, Prisma, SessionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FinishGameDto } from './dto/finish-game.dto';
import { StartGameDto } from './dto/start-game.dto';
import { Cell, assertPlayable, generateGrid } from './grid.generator';

/** Сколько незакрытых сессий держим на пользователя — остальные помечаем брошенными. */
const MAX_OPEN_SESSIONS = 5;

@Injectable()
export class GameService {
  constructor(private readonly prisma: PrismaService) {}

  async start(userId: string, dto: StartGameDto) {
    assertPlayable(dto.mode, dto.size);

    const { cells, sequence } = generateGrid(dto.mode, dto.size);

    // Всё, что игрок начал и не доиграл, закрываем как брошенное
    await this.abandonStale(userId);

    const session = await this.prisma.gameSession.create({
      data: {
        userId,
        mode: dto.mode,
        size: dto.size,
        fixation: dto.fixation ?? false,
        cells: cells as unknown as Prisma.InputJsonValue,
        sequence: sequence as unknown as Prisma.InputJsonValue,
      },
    });

    return this.toBoardView(session);
  }

  async findOne(userId: string, id: string) {
    const session = await this.prisma.gameSession.findFirst({
      where: { id, userId },
      include: { taps: { orderBy: { atMs: 'asc' } } },
    });
    if (!session) {
      throw new NotFoundException('Сессия не найдена');
    }

    return {
      ...this.toBoardView(session),
      ...this.toResultView(session),
      taps: session.taps.map((tap) => ({
        step: tap.step,
        target: tap.target,
        value: tap.value,
        correct: tap.correct,
        atMs: tap.atMs,
        reactionMs: tap.reactionMs,
      })),
    };
  }

  async finish(userId: string, id: string, dto: FinishGameDto) {
    const session = await this.prisma.gameSession.findFirst({ where: { id, userId } });
    if (!session) {
      throw new NotFoundException('Сессия не найдена');
    }
    if (session.status !== SessionStatus.IN_PROGRESS) {
      throw new ConflictException('Эта сессия уже закрыта');
    }

    const cells = session.cells as unknown as Cell[];
    const sequence = session.sequence as unknown as number[];
    const valueById = new Map(cells.map((cell) => [cell.id, this.label(cell)]));

    // Сервер сам решает, какое нажатие верное — клиент присылает только факты
    const ordered = [...dto.taps].sort((a, b) => a.atMs - b.atMs);
    const tapRows: Prisma.TapCreateManyInput[] = [];
    const reactions: number[] = [];

    let step = 0;
    let correctTaps = 0;
    let wrongTaps = 0;
    let lastCorrectAtMs = 0;

    for (const tap of ordered) {
      const expectedId = sequence[step];
      if (expectedId === undefined) {
        break; // таблица уже пройдена, лишние нажатия игнорируем
      }

      const correct = tap.cellId === expectedId;
      const reactionMs = correct ? Math.max(0, tap.atMs - lastCorrectAtMs) : 0;

      tapRows.push({
        sessionId: session.id,
        step: step + 1,
        target: valueById.get(expectedId) ?? '?',
        value: valueById.get(tap.cellId) ?? '?',
        correct,
        atMs: tap.atMs,
        reactionMs,
      });

      if (correct) {
        correctTaps += 1;
        reactions.push(reactionMs);
        lastCorrectAtMs = tap.atMs;
        step += 1;
      } else {
        wrongTaps += 1;
      }
    }

    const completed = step === sequence.length;
    const serverDurationMs = Math.max(0, Date.now() - session.startedAt.getTime());
    // Клиентский замер точнее (без сети), но не может быть больше серверного
    const durationMs = Math.min(Math.max(dto.durationMs, lastCorrectAtMs), serverDurationMs);

    const totalTaps = correctTaps + wrongTaps;
    const accuracy = totalTaps > 0 ? correctTaps / totalTaps : null;

    const previousBest = completed
      ? await this.prisma.gameSession.findFirst({
          where: {
            userId,
            mode: session.mode,
            size: session.size,
            status: SessionStatus.FINISHED,
            durationMs: { not: null },
          },
          orderBy: { durationMs: 'asc' },
          select: { durationMs: true },
        })
      : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (tapRows.length > 0) {
        await tx.tap.createMany({ data: tapRows });
      }
      return tx.gameSession.update({
        where: { id: session.id },
        data: {
          status: completed ? SessionStatus.FINISHED : SessionStatus.ABANDONED,
          finishedAt: new Date(),
          durationMs,
          serverDurationMs,
          correctTaps,
          wrongTaps,
          accuracy,
          avgReactionMs: reactions.length ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length) : null,
          bestReactionMs: reactions.length ? Math.min(...reactions) : null,
          worstReactionMs: reactions.length ? Math.max(...reactions) : null,
        },
      });
    });

    const previousBestMs = previousBest?.durationMs ?? null;

    return {
      ...this.toResultView(updated),
      completed,
      isPersonalBest: completed && (previousBestMs === null || durationMs < previousBestMs),
      previousBestMs,
    };
  }

  async abandon(userId: string, id: string) {
    const { count } = await this.prisma.gameSession.updateMany({
      where: { id, userId, status: SessionStatus.IN_PROGRESS },
      data: { status: SessionStatus.ABANDONED, finishedAt: new Date() },
    });
    if (count === 0) {
      throw new NotFoundException('Незавершённая сессия не найдена');
    }
    return { id, status: SessionStatus.ABANDONED };
  }

  /** Доступные режимы и размеры — фронт строит по этому свои настройки. */
  catalog() {
    return {
      modes: [
        {
          id: GameMode.CLASSIC,
          title: 'Классическая',
          hint: 'Числа от 1 до N² по возрастанию',
          maxSize: 9,
        },
        {
          id: GameMode.REVERSE,
          title: 'Обратная',
          hint: 'Числа по убыванию, от N² к 1',
          maxSize: 9,
        },
        {
          id: GameMode.GORBOV,
          title: 'Красно-чёрная',
          hint: 'Чёрные вверх, красные вниз, попеременно',
          maxSize: 9,
        },
        {
          id: GameMode.LETTERS,
          title: 'Буквенная',
          hint: 'Буквы русского алфавита по порядку',
          maxSize: 5,
        },
      ],
      minSize: 3,
    };
  }

  private label(cell: Cell): string {
    return cell.group === 'red' ? `${cell.value} (кр.)` : cell.value;
  }

  private async abandonStale(userId: string) {
    const open = await this.prisma.gameSession.findMany({
      where: { userId, status: SessionStatus.IN_PROGRESS },
      orderBy: { startedAt: 'desc' },
      select: { id: true },
      skip: MAX_OPEN_SESSIONS - 1,
    });
    if (open.length === 0) {
      return;
    }
    await this.prisma.gameSession.updateMany({
      where: { id: { in: open.map((s) => s.id) } },
      data: { status: SessionStatus.ABANDONED, finishedAt: new Date() },
    });
  }

  private toBoardView(session: GameSession) {
    return {
      id: session.id,
      mode: session.mode,
      size: session.size,
      fixation: session.fixation,
      status: session.status,
      startedAt: session.startedAt.toISOString(),
      cells: session.cells as unknown as Cell[],
      sequence: session.sequence as unknown as number[],
    };
  }

  private toResultView(session: GameSession) {
    return {
      id: session.id,
      mode: session.mode,
      size: session.size,
      fixation: session.fixation,
      status: session.status,
      startedAt: session.startedAt.toISOString(),
      finishedAt: session.finishedAt?.toISOString() ?? null,
      durationMs: session.durationMs,
      correctTaps: session.correctTaps,
      wrongTaps: session.wrongTaps,
      accuracy: session.accuracy,
      avgReactionMs: session.avgReactionMs,
      bestReactionMs: session.bestReactionMs,
      worstReactionMs: session.worstReactionMs,
    };
  }
}
