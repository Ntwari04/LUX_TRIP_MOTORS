import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';

const SELECT_SAFE_FIELDS = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

@Injectable()
export class AdminUsersService {
  constructor(private prisma: PrismaService) {}

  list() {
    return this.prisma.adminUser.findMany({ select: SELECT_SAFE_FIELDS, orderBy: { createdAt: 'asc' } });
  }

  async create(dto: CreateAdminUserDto) {
    const existing = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('An admin with this email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.adminUser.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        passwordHash,
        role: dto.role ?? AdminRole.STAFF,
      },
      select: SELECT_SAFE_FIELDS,
    });
  }

  async setActive(id: string, isActive: boolean) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) throw new NotFoundException('Admin user not found');

    return this.prisma.adminUser.update({
      where: { id },
      data: { isActive },
      select: SELECT_SAFE_FIELDS,
    });
  }
}
