import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { AuthPayload, JwtAuthGuard } from './jwt-auth.guard';

class RegisterDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt ignores bytes past 72, and huge inputs cost CPU
  public password!: string;
}

// Login accepts any password registration ever accepted; the JSON body limit bounds size, and bcrypt reads only 72 bytes.
class LoginDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @MinLength(1)
  public password!: string;
}

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('auth/register')
  public async register(
    @Body() body: RegisterDto,
  ): Promise<{ token: string }> {
    return this.authService.register(body.email, body.password);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('auth/login')
  public async login(@Body() body: LoginDto): Promise<{ token: string }> {
    return this.authService.login(body.email, body.password);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  public async me(
    @CurrentUser() user: AuthPayload,
  ): Promise<{ email: string; isModerator: boolean }> {
    return this.authService.me(user.sub);
  }
}
