import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AdminRole } from '@prisma/client';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  type: 'customer' | 'admin';
  role?: AdminRole;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.accessSecret')!,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    if (payload.type === 'customer') {
      // Revokes access immediately after a data-deletion request is approved, even for an
      // already-issued JWT still within its validity window.
      const customer = await this.prisma.customer.findUnique({ where: { id: payload.sub }, select: { isDeleted: true } });
      if (!customer || customer.isDeleted) {
        throw new UnauthorizedException('This account is no longer active');
      }
    }
    return { id: payload.sub, type: payload.type, role: payload.role };
  }
}
