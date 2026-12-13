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
import { Throttle } from '@nestjs/throttler';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LessonDto } from '../lessons/lessons.service';
import { SentenceValidationResult, UiLang } from './domain/sentence-validator';
import { PracticeService } from './practice.service';

class CheckSentencesDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  public word!: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @IsString({ each: true })
  @MaxLength(2000, { each: true })
  public sentences!: [string, string];

  @IsIn(['en', 'uk'])
  public lang!: UiLang;
}

@ApiTags('practice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('practice')
export class PracticeController {
  constructor(private readonly practiceService: PracticeService) {}

  @Get('lessons')
  public async listLessons(
    @CurrentUser() user: AuthPayload,
  ): Promise<LessonDto[]> {
    return this.practiceService.listAvailableLessons(user.sub);
  }

  @Get('lessons/:number/words')
  public async getWords(
    @CurrentUser() user: AuthPayload,
    @Param('number', ParseIntPipe) number: number,
  ): Promise<{ lesson: LessonDto; words: { id: number; word: string }[] }> {
    return this.practiceService.getLessonWords(user.sub, number);
  }

  // Each call can cost a paid LLM request.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('check')
  public async check(
    @Body() body: CheckSentencesDto,
  ): Promise<[SentenceValidationResult, SentenceValidationResult]> {
    return this.practiceService.checkSentences({
      word: body.word,
      sentences: body.sentences,
      lang: body.lang,
    });
  }
}
