import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CardDto,
  OwnSetDto,
  Pos,
  VocabularyService,
} from './vocabulary.service';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

class SetNameDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  public name!: string;
}

class OwnWordDtoBody {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  public word!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  public definition!: string;

  @IsOptional()
  @IsIn(['v', 'adj', 'n', 'adv', 'other'])
  public pos?: Pos;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  public synonym?: string;
}

@ApiTags('vocabulary')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class VocabularyController {
  constructor(private readonly vocabularyService: VocabularyService) {}

  @Get('vocabulary/sets')
  public async listC1Sets(@CurrentUser() user: AuthPayload): Promise<{
    sets: { id: number; number: number; wordCount: number }[];
    ownSets: number;
  }> {
    return this.vocabularyService.listC1Sets(user.sub);
  }

  @Get('vocabulary/sets/:id')
  public async getC1Set(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ number: number; cards: CardDto[] }> {
    return this.vocabularyService.getC1Set(id);
  }

  @Get('own-word-sets')
  public async listOwnSets(
    @CurrentUser() user: AuthPayload,
  ): Promise<OwnSetDto[]> {
    return this.vocabularyService.listOwnSets(user.sub);
  }

  @Get('own-word-sets/:id')
  public async getOwnSet(
    @CurrentUser() user: AuthPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.getOwnSet(user.sub, id);
  }

  @Post('own-word-sets')
  public async createOwnSet(
    @CurrentUser() user: AuthPayload,
    @Body() body: SetNameDto,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.createOwnSet(user.sub, body.name);
  }

  @Patch('own-word-sets/:id')
  public async renameOwnSet(
    @CurrentUser() user: AuthPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: SetNameDto,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.renameOwnSet(user.sub, id, body.name);
  }

  @Delete('own-word-sets/:id')
  public async deleteOwnSet(
    @CurrentUser() user: AuthPayload,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.vocabularyService.deleteOwnSet(user.sub, id);
  }

  @Post('own-word-sets/:setId/words')
  public async createOwnWord(
    @CurrentUser() user: AuthPayload,
    @Param('setId', ParseIntPipe) setId: number,
    @Body() body: OwnWordDtoBody,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.saveOwnWord({
      userId: user.sub,
      setId,
      input: body,
    });
  }

  @Patch('own-word-sets/:setId/words/:wordId')
  public async updateOwnWord(
    @CurrentUser() user: AuthPayload,
    @Param('setId', ParseIntPipe) setId: number,
    @Param('wordId', ParseIntPipe) wordId: number,
    @Body() body: OwnWordDtoBody,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.saveOwnWord({
      userId: user.sub,
      setId,
      input: body,
      wordId,
    });
  }

  @Delete('own-word-sets/:setId/words/:wordId')
  public async deleteOwnWord(
    @CurrentUser() user: AuthPayload,
    @Param('setId', ParseIntPipe) setId: number,
    @Param('wordId', ParseIntPipe) wordId: number,
  ): Promise<OwnSetDto> {
    return this.vocabularyService.deleteOwnWord(user.sub, setId, wordId);
  }
}
