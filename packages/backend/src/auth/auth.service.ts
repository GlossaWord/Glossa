import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { LessonMode, LessonStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthPayload } from './jwt-auth.guard';
import { jwtSecret } from './jwt-secret';

// Compared when the email is unknown so login timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('glossa-dummy-password', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  public async register(
    emailRaw: string,
    password: string,
  ): Promise<{ token: string }> {
    const email = emailRaw.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new BadRequestException('Invalid email address');
    }
    if (!password || password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma
      .$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          isDemo: email === 'glossademo@gmail.com',
        },
      });

      const starterLessons = await tx.lesson.findMany({
        where: {
          languageCode: 'en',
          level: 'C1',
          lessonNumber: 1,
          mode: { in: [LessonMode.EASY, LessonMode.HARD] },
        },
      });

      if (starterLessons.length > 0) {
        await tx.lessonProgress.createMany({
          data: starterLessons.map((l) => ({
            userId: created.id,
            lessonId: l.id,
            status: LessonStatus.UNLOCKED,
            bestHearts: 0,
          })),
        });
      }

      return created;
    })
      .catch((err: unknown) => {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === 'P2002'
        ) {
          throw new ConflictException('Email is already registered');
        }
        throw err;
      });

    return { token: await this.signToken(user) };
  }

  public async login(
    emailRaw: string,
    password: string,
  ): Promise<{ token: string }> {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !user.passwordHash || !matches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return { token: await this.signToken(user) };
  }

  public async me(
    userId: string,
  ): Promise<{ email: string; isModerator: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, isModerator: true },
    });
    if (!user || !user.email) {
      throw new UnauthorizedException('User not found');
    }
    return { email: user.email, isModerator: user.isModerator };
  }

  private async signToken(user: {
    id: string;
    email: string | null;
    isModerator: boolean;
  }): Promise<string> {
    const payload: AuthPayload = {
      sub: user.id,
      email: user.email ?? '',
      isModerator: user.isModerator,
      typ: 'access',
    };
    return this.jwtService.signAsync(payload, {
      secret: jwtSecret(),
      expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as '7d',
    });
  }
}
