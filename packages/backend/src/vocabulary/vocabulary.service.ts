import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LessonMode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { stripLevelTag } from '../quiz/domain/quiz-generator';

export type Pos = 'v' | 'adj' | 'n' | 'adv' | 'other';

export interface CardDto {
  id: number;
  word: string;
  definition: string;
  pos?: Pos;
  synonyms: string[];
  translation?: string;
}

export interface OwnWordDto {
  id: number;
  word: string;
  definition: string;
  pos?: Pos;
  synonym?: string;
}

export interface OwnSetDto {
  id: number;
  name: string;
  words: OwnWordDto[];
}

export interface OwnWordInput {
  word: string;
  definition: string;
  pos?: Pos;
  synonym?: string;
}

const LIMITS = {
  sets: 20,
  words: 40,
  cardChars: 1000,
  setName: 30,
} as const;

function normalizePos(raw: string | null | undefined): Pos | undefined {
  if (!raw) return undefined;
  const v = raw.trim().toLowerCase();
  if (v === 'v' || v === 'verb') return 'v';
  if (v === 'adj' || v === 'adjective') return 'adj';
  if (v === 'n' || v === 'noun') return 'n';
  if (v === 'adv' || v === 'adverb') return 'adv';
  return 'other';
}

@Injectable()
export class VocabularyService {
  constructor(private readonly prisma: PrismaService) {}

  public async listC1Sets(userId: string): Promise<{
    sets: { id: number; number: number; wordCount: number }[];
    ownSets: number;
  }> {
    const [lessons, ownSets] = await Promise.all([
      this.prisma.lesson.findMany({
        where: { languageCode: 'en', level: 'C1', mode: LessonMode.HARD },
        orderBy: { lessonNumber: 'asc' },
        include: { _count: { select: { lessonWords: true } } },
      }),
      this.prisma.ownWordSet.count({ where: { userId } }),
    ]);

    return {
      sets: lessons.map((l) => ({
        id: l.lessonNumber,
        number: l.lessonNumber,
        wordCount: l._count.lessonWords,
      })),
      ownSets,
    };
  }

  public async getC1Set(
    setNumber: number,
  ): Promise<{ number: number; cards: CardDto[] }> {
    const lesson = await this.prisma.lesson.findUnique({
      where: {
        languageCode_level_lessonNumber_mode: {
          languageCode: 'en',
          level: 'C1',
          lessonNumber: setNumber,
          mode: LessonMode.HARD,
        },
      },
      include: {
        lessonWords: {
          orderBy: { orderIndex: 'asc' },
          include: {
            word: {
              include: {
                translations: { where: { targetLangCode: 'uk' } },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Vocabulary set not found');
    }

    return {
      number: lesson.lessonNumber,
      cards: lesson.lessonWords.map((lw) => ({
        id: lw.word.id,
        word: lw.word.word,
        definition: lw.word.definition,
        pos: normalizePos(lw.word.partOfSpeech),
        synonyms: lw.word.synonyms.map((s) => stripLevelTag(s)).filter(Boolean),
        translation: lw.word.translations[0]?.translation,
      })),
    };
  }

  public async listOwnSets(userId: string): Promise<OwnSetDto[]> {
    const sets = await this.prisma.ownWordSet.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      include: { words: { orderBy: { id: 'asc' } } },
    });
    return sets.map((s) => this.mapOwnSet(s));
  }

  public async getOwnSet(userId: string, setId: number): Promise<OwnSetDto> {
    const set = await this.prisma.ownWordSet.findFirst({
      where: { id: setId, userId },
      include: { words: { orderBy: { id: 'asc' } } },
    });
    if (!set) {
      throw new NotFoundException('Own word set not found');
    }
    return this.mapOwnSet(set);
  }

  public async createOwnSet(
    userId: string,
    rawName: string,
  ): Promise<OwnSetDto> {
    const name = rawName.trim();
    if (!name || name.length > LIMITS.setName) {
      throw new BadRequestException('Set name must be 1-30 characters');
    }

    // The per-user lock keeps the limit checks and the insert atomic.
    const created = await this.prisma.$transaction(async (tx) => {
      await this.prisma.lockUser(tx, 'vocabulary', userId);
      const existing = await tx.ownWordSet.findMany({
        where: { userId },
        include: { _count: { select: { words: true } } },
      });

      if (existing.length >= LIMITS.sets) {
        throw new ConflictException({ reason: 'limit' });
      }
      if (existing.some((s) => s._count.words === 0)) {
        throw new ConflictException({ reason: 'empty-set' });
      }
      if (existing.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
        throw new ConflictException({ reason: 'name' });
      }

      return tx.ownWordSet.create({
        data: { userId, name },
        include: { words: true },
      });
    });
    return this.mapOwnSet(created);
  }

  public async renameOwnSet(
    userId: string,
    setId: number,
    rawName: string,
  ): Promise<OwnSetDto> {
    const name = rawName.trim();
    if (!name || name.length > LIMITS.setName) {
      throw new BadRequestException('Set name must be 1-30 characters');
    }

    // Same vocabulary lock as create, so two renames cannot both pass the case-insensitive name check.
    const updated = await this.prisma.$transaction(async (tx) => {
      await this.prisma.lockUser(tx, 'vocabulary', userId);
      const sets = await tx.ownWordSet.findMany({ where: { userId } });
      const target = sets.find((s) => s.id === setId);
      if (!target) {
        throw new NotFoundException('Own word set not found');
      }
      if (
        sets.some(
          (s) => s.id !== setId && s.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        throw new ConflictException({ reason: 'name' });
      }

      return tx.ownWordSet.update({
        where: { id: setId },
        data: { name },
        include: { words: { orderBy: { id: 'asc' } } },
      });
    });
    return this.mapOwnSet(updated);
  }

  public async deleteOwnSet(userId: string, setId: number): Promise<void> {
    const set = await this.prisma.ownWordSet.findFirst({
      where: { id: setId, userId },
    });
    if (!set) {
      throw new NotFoundException('Own word set not found');
    }
    await this.prisma.ownWordSet.delete({ where: { id: setId } });
  }

  public async saveOwnWord(params: {
    userId: string;
    setId: number;
    input: OwnWordInput;
    wordId?: number;
  }): Promise<OwnSetDto> {
    const word = params.input.word.trim();
    const definition = params.input.definition.trim();
    if (!word) {
      throw new BadRequestException({ field: 'word' });
    }
    if (!definition) {
      throw new BadRequestException({ field: 'definition' });
    }
    if (word.length + definition.length > LIMITS.cardChars) {
      throw new HttpException('Card text too long', HttpStatus.PAYLOAD_TOO_LARGE);
    }

    await this.prisma.$transaction(async (tx) => {
      await this.prisma.lockUser(tx, 'vocabulary', params.userId);
      const set = await tx.ownWordSet.findFirst({
        where: { id: params.setId, userId: params.userId },
        include: { _count: { select: { words: true } } },
      });
      if (!set) {
        throw new NotFoundException('Own word set not found');
      }

      const synonyms = params.input.synonym?.trim()
        ? [params.input.synonym.trim()]
        : [];
      const partOfSpeech = params.input.pos ?? 'other';

      if (params.wordId !== undefined) {
        const existingWord = await tx.word.findFirst({
          where: { id: params.wordId, setId: params.setId, ownerId: params.userId },
        });
        if (!existingWord) {
          throw new NotFoundException('Own word not found');
        }
        await tx.word.update({
          where: { id: params.wordId },
          data: { word, definition, partOfSpeech, synonyms },
        });
      } else {
        if (set._count.words >= LIMITS.words) {
          throw new ConflictException({ reason: 'full' });
        }
        await tx.word.create({
          data: {
            languageCode: 'en',
            level: 'OWN',
            word,
            definition,
            partOfSpeech,
            synonyms,
            ownerId: params.userId,
            setId: params.setId,
          },
        });
      }
    });

    return this.getOwnSet(params.userId, params.setId);
  }

  public async deleteOwnWord(
    userId: string,
    setId: number,
    wordId: number,
  ): Promise<OwnSetDto> {
    const word = await this.prisma.word.findFirst({
      where: { id: wordId, setId, ownerId: userId },
    });
    if (!word) {
      throw new NotFoundException('Own word not found');
    }
    await this.prisma.word.delete({ where: { id: wordId } });
    return this.getOwnSet(userId, setId);
  }

  private mapOwnSet(set: {
    id: number;
    name: string;
    words: {
      id: number;
      word: string;
      definition: string;
      partOfSpeech: string;
      synonyms: string[];
    }[];
  }): OwnSetDto {
    return {
      id: set.id,
      name: set.name,
      words: set.words.map((w) => ({
        id: w.id,
        word: w.word,
        definition: w.definition,
        pos: normalizePos(w.partOfSpeech),
        synonym: w.synonyms[0],
      })),
    };
  }
}
