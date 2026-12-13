import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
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
  /** Absent on tokens issued before purposes existed; those are access tokens. */
  typ?: string;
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
    let payload: AuthPayload;
    try {
      payload = await this.jwtService.verifyAsync<AuthPayload>(token, {
        secret: jwtSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    // Other signed tokens (e.g. quiz attempts) share the secret but are not access credentials.
    if (payload.typ !== undefined && payload.typ !== 'access') {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Roles come from the database so demotion and deletion apply at once, not at token expiry.
    let user: { isModerator: boolean } | null;
    try {
      user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { isModerator: true },
      });
    } catch {
      // A database fault is not an expired session; the client must not clear its credentials for it.
      throw new ServiceUnavailableException('Authentication is temporarily unavailable');
    }
    if (!user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    req.user = { ...payload, isModerator: user.isModerator };
    return true;
  }
}
