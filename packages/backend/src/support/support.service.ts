import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SupportStatus } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

export interface SupportMessageDto {
  id: number;
  body: string;
  createdAt: string;
  status: 'waiting' | 'answered';
  reply?: string;
  repliedAt?: string;
}

export interface TicketDto {
  id: number;
  userLabel: string;
  body: string;
  createdAt: string;
  isSpam: boolean;
}

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_BODY_CHARS = 10000;

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  public async sendMessage(userId: string, rawBody: string): Promise<void> {
    const body = rawBody.trim();
    if (!body || body.length > MAX_BODY_CHARS) {
      throw new BadRequestException('Message must be 1-10000 characters');
    }

    // The per-user lock makes the rate-limit check and the insert one step.
    const saved = await this.prisma.$transaction(async (tx) => {
      await this.prisma.lockUser(tx, 'support', userId);
      const latest = await tx.supportMessage.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });

      if (latest) {
        const elapsed = Date.now() - latest.createdAt.getTime();
        if (elapsed < ONE_HOUR_MS) {
          const minutesLeft = Math.max(
            1,
            Math.ceil((ONE_HOUR_MS - elapsed) / 60000),
          );
          throw new HttpException(
            { message: 'Rate limit exceeded', minutesLeft },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
      }

      return tx.supportMessage.create({
        data: { userId, body },
        include: { user: { select: { email: true } } },
      });
    });

    await this.notifyAdminEmail(saved.id, saved.user.email ?? userId, body);
  }

  public async listUserMessages(userId: string): Promise<SupportMessageDto[]> {
    const rows = await this.prisma.supportMessage.findMany({
      where: { userId },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((r) => ({
      id: r.id,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      status: r.status === SupportStatus.WAITING ? 'waiting' : 'answered',
      reply: r.reply ?? undefined,
      repliedAt: r.answeredAt?.toISOString(),
    }));
  }

  public async listOpenTickets(): Promise<TicketDto[]> {
    const rows = await this.prisma.supportMessage.findMany({
      where: { status: SupportStatus.WAITING },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { email: true } } },
    });

    return rows.map((r) => ({
      id: r.id,
      userLabel: r.user.email ?? r.userId,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      isSpam: r.isSpam,
    }));
  }

  public async answerTicket(params: {
    moderatorId: string;
    ticketId: number;
    reply: string;
    isSpam: boolean;
  }): Promise<void> {
    const reply = params.reply.trim();
    if (!reply) {
      throw new BadRequestException('Reply must not be empty');
    }

    const ticket = await this.prisma.supportMessage.findUnique({
      where: { id: params.ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Support ticket not found');
    }
    if (ticket.status === SupportStatus.ANSWERED) {
      throw new ConflictException('Ticket already answered');
    }

    // Conditional update: only one moderator can move a ticket out of WAITING.
    const { count } = await this.prisma.supportMessage.updateMany({
      where: { id: params.ticketId, status: SupportStatus.WAITING },
      data: {
        status: SupportStatus.ANSWERED,
        reply,
        isSpam: params.isSpam,
        answeredById: params.moderatorId,
        answeredAt: new Date(),
      },
    });
    if (count === 0) {
      throw new ConflictException('Ticket already answered');
    }
  }

  private async notifyAdminEmail(
    ticketId: number,
    sender: string,
    body: string,
  ): Promise<void> {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    const adminEmail = process.env.ADMIN_EMAIL?.trim();
    if (!host || !user || !pass || !adminEmail) {
      return;
    }

    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      await transporter.sendMail({
        from: user,
        to: adminEmail,
        subject: `[Glossa Support #${ticketId}] New question from ${sender}`,
        text: `From: ${sender}\n\n${body}`,
      });
    } catch (err) {
      console.error('Support notification email failed:', err);
    }
  }
}
