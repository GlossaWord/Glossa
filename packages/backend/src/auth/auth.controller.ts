import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { AuthPayload, JwtAuthGuard } from './jwt-auth.guard';

class CredentialsDto {
  @IsEmail()
  public email!: string;

  @IsString()
  @MinLength(8)
  public password!: string;
}

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/register')
  public async register(
    @Body() body: CredentialsDto,
  ): Promise<{ token: string }> {
    return this.authService.register(body.email, body.password);
  }

  @Post('auth/login')
  public async login(@Body() body: CredentialsDto): Promise<{ token: string }> {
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
