import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface UserSettingsInput {
  theme?: 'dark-royal' | 'light-aqua';
  fontSize?: 'sm' | 'md' | 'lg';
  heartColor?: 'red' | 'gold';
  minimalism?: boolean;
  language?: 'en' | 'uk';
}

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  public async getSettings(userId: string): Promise<{
    settings: Record<string, unknown>;
    activeLanguages: { code: string; name: string }[];
  }> {
    const [user, activeLanguages] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { settingsJson: true, nativeLangCode: true },
      }),
      this.prisma.language.findMany({
        where: { isActive: true },
        select: { code: true, name: true },
        orderBy: { code: 'asc' },
      }),
    ]);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const current = (user.settingsJson as Record<string, unknown>) ?? {};
    return {
      settings: { language: user.nativeLangCode, ...current },
      activeLanguages,
    };
  }

  public async updateSettings(
    userId: string,
    patch: UserSettingsInput,
  ): Promise<Record<string, unknown>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { settingsJson: true, nativeLangCode: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const current = (user.settingsJson as Record<string, unknown>) ?? {};
    const merged: Record<string, unknown> = { ...current };
    for (const [key, val] of Object.entries(patch)) {
      if (val !== undefined) {
        merged[key] = val;
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        settingsJson: merged as Prisma.InputJsonValue,
        nativeLangCode: patch.language ?? user.nativeLangCode,
      },
    });

    return merged;
  }
}
