import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthPayload, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SettingsService } from './settings.service';

class UpdateSettingsDto {
  @IsOptional()
  @IsIn(['dark-royal', 'light-aqua'])
  public theme?: 'dark-royal' | 'light-aqua';

  @IsOptional()
  @IsIn(['sm', 'md', 'lg'])
  public fontSize?: 'sm' | 'md' | 'lg';

  @IsOptional()
  @IsIn(['red', 'gold'])
  public heartColor?: 'red' | 'gold';

  @IsOptional()
  @IsBoolean()
  public minimalism?: boolean;

  @IsOptional()
  @IsIn(['en', 'uk'])
  public language?: 'en' | 'uk';
}

@ApiTags('settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  public async getSettings(@CurrentUser() user: AuthPayload): Promise<{
    settings: Record<string, unknown>;
    activeLanguages: { code: string; name: string }[];
  }> {
    return this.settingsService.getSettings(user.sub);
  }

  @Patch()
  public async updateSettings(
    @CurrentUser() user: AuthPayload,
    @Body() body: UpdateSettingsDto,
  ): Promise<Record<string, unknown>> {
    return this.settingsService.updateSettings(user.sub, body);
  }
}
