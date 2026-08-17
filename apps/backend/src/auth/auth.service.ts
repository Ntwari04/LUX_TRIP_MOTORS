import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AdminRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AdminLoginDto } from './dto/admin-login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  /** Used to silently sign in a customer created via guest checkout — no separate login step. */
  signCustomerToken(customerId: string): string {
    return this.jwt.sign(
      { sub: customerId, type: 'customer' },
      { secret: this.config.get<string>('jwt.accessSecret'), expiresIn: this.config.get<string>('jwt.customerTtl') },
    );
  }

  private signAdminToken(adminId: string, role: AdminRole): string {
    return this.jwt.sign(
      { sub: adminId, type: 'admin', role },
      { secret: this.config.get<string>('jwt.accessSecret'), expiresIn: this.config.get<string>('jwt.adminTtl') },
    );
  }

  async adminLogin(dto: AdminLoginDto): Promise<{ accessToken: string }> {
    const admin = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const matches = await bcrypt.compare(dto.password, admin.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return { accessToken: this.signAdminToken(admin.id, admin.role) };
  }
}
