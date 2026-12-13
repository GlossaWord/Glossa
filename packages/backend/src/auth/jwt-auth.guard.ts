import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { jwtSecret } from './jwt-secret';

export interface AuthPayload {
  sub: string;
  email: string;
  isModerator: boolean;
}

export interface AuthenticatedRequest extends Request {
  user: AuthPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const token = authHeader.slice(7).trim();
    try {
      const payload = await this.jwtService.verifyAsync<AuthPayload>(token, {
        secret: jwtSecret(),
      });
      // Roles come from the database so demotion and deletion apply at once, not at token expiry.
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { isModerator: true },
      });
      if (!user) throw new Error('unknown user');
      req.user = { ...payload, isModerator: user.isModerator };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
