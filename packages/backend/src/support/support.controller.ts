import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ModeratorGuard } from '../auth/moderator.guard';
import { SupportMessageDto, SupportService, TicketDto } from './support.service';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

class SendSupportDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  public body!: string;
}

class AnswerTicketDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  public reply!: string;

  @IsBoolean()
  public isSpam!: boolean;
}

@ApiTags('support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('support')
  public async sendSupport(
    @CurrentUser() user: AuthPayload,
    @Body() body: SendSupportDto,
  ): Promise<void> {
    return this.supportService.sendMessage(user.sub, body.body);
  }

  @Get('support/messages')
  public async supportMessages(
    @CurrentUser() user: AuthPayload,
  ): Promise<SupportMessageDto[]> {
    return this.supportService.listUserMessages(user.sub);
  }

  @UseGuards(ModeratorGuard)
  @Get('moderate/tickets')
  public async openTickets(): Promise<TicketDto[]> {
    return this.supportService.listOpenTickets();
  }

  @UseGuards(ModeratorGuard)
  @Post('moderate/tickets/:id/answer')
  public async answerTicket(
    @CurrentUser() user: AuthPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AnswerTicketDto,
  ): Promise<void> {
    return this.supportService.answerTicket({
      moderatorId: user.sub,
      ticketId: id,
      reply: body.reply,
      isSpam: body.isSpam,
    });
  }
}
