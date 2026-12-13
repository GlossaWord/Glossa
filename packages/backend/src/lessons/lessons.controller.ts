import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TrackMode } from './domain/lesson-progression.service';
import { LessonDto, LessonsService } from './lessons.service';

class SubmitResultDto {
  @IsInt()
  @Min(0)
  @Max(3)
  public hearts!: number;

  // Required only for passing results; the service enforces that.
  @IsOptional()
  @IsString()
  public attempt?: string;
}

@ApiTags('lessons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get()
  public async list(
    @CurrentUser() user: AuthPayload,
    @Query('mode') modeRaw = 'easy',
  ): Promise<LessonDto[]> {
    const mode = this.lessonsService.parseMode(modeRaw);
    return this.lessonsService.listLessons(user.sub, mode);
  }

  @Get(':mode/:number')
  public async getOne(
    @CurrentUser() user: AuthPayload,
    @Param('mode') modeRaw: string,
    @Param('number', ParseIntPipe) number: number,
  ): Promise<LessonDto> {
    const mode = this.lessonsService.parseMode(modeRaw);
    const { dto } = await this.lessonsService.getLessonOrThrow(
      user.sub,
      mode,
      number,
    );
    return dto;
  }

  @Post(':mode/:number/result')
  public async submitResult(
    @CurrentUser() user: AuthPayload,
    @Param('mode') modeRaw: string,
    @Param('number', ParseIntPipe) number: number,
    @Body() body: SubmitResultDto,
  ): Promise<{
    bestHearts: number;
    next: { mode: TrackMode; number: number } | null;
  }> {
    const mode = this.lessonsService.parseMode(modeRaw);
    return this.lessonsService.submitResult({
      userId: user.sub,
      mode,
      lessonNumber: number,
      hearts: body.hearts,
      attempt: body.attempt,
    });
  }
}
