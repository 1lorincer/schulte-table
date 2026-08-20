import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async profile(userId: string) {
    const [user, gamesPlayed] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { id: true, displayName: true, createdAt: true, lastSeenAt: true },
      }),
      this.prisma.gameSession.count({ where: { userId, status: 'FINISHED' } }),
    ]);

    return { ...user, gamesPlayed };
  }

  async rename(userId: string, displayName: string | null) {
    const trimmed = displayName?.trim();
    await this.prisma.user.update({
      where: { id: userId },
      data: { displayName: trimmed ? trimmed : null },
    });
    return this.profile(userId);
  }
}
