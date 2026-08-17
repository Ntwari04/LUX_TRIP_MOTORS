import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, VehicleStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleCategoryDto } from './dto/create-vehicle-category.dto';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { QueryVehiclesDto } from './dto/query-vehicles.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING_PAYMENT,
  BookingStatus.CONFIRMED,
  BookingStatus.ACTIVE,
];

@Injectable()
export class VehiclesService {
  constructor(private prisma: PrismaService) {}

  // ---------- Categories ----------

  listCategories() {
    return this.prisma.vehicleCategory.findMany({ orderBy: { name: 'asc' } });
  }

  createCategory(dto: CreateVehicleCategoryDto) {
    return this.prisma.vehicleCategory.create({ data: dto });
  }

  async deleteCategory(id: string) {
    const inUse = await this.prisma.vehicle.count({ where: { categoryId: id } });
    if (inUse > 0) {
      throw new BadRequestException('Cannot delete a category that still has vehicles assigned to it');
    }
    await this.prisma.vehicleCategory.delete({ where: { id } });
  }

  // ---------- Vehicles ----------

  async list(query: QueryVehiclesDto) {
    const page = query.page && query.page > 0 ? query.page : 1;
    const pageSize = query.pageSize && query.pageSize > 0 ? Math.min(query.pageSize, 100) : 20;

    let dateFilter = {};
    if (query.startAt && query.endAt) {
      const startAt = new Date(query.startAt);
      const endAt = new Date(query.endAt);
      if (startAt >= endAt) {
        throw new BadRequestException('startAt must be before endAt');
      }
      dateFilter = {
        bookings: {
          none: {
            status: { in: ACTIVE_BOOKING_STATUSES },
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
        },
      };
    }

    const where = {
      status: VehicleStatus.ACTIVE,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.location ? { location: { equals: query.location, mode: 'insensitive' as const } } : {}),
      ...dateFilter,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.vehicle.findMany({
        where,
        include: { category: true, photos: { orderBy: { position: 'asc' } } },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.vehicle.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async listAllForAdmin() {
    return this.prisma.vehicle.findMany({
      include: { category: true, photos: { orderBy: { position: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id },
      include: { category: true, photos: { orderBy: { position: 'asc' } } },
    });
    if (!vehicle) throw new NotFoundException('Vehicle not found');
    return vehicle;
  }

  async create(dto: CreateVehicleDto) {
    const category = await this.prisma.vehicleCategory.findUnique({ where: { id: dto.categoryId } });
    if (!category) throw new BadRequestException('Unknown vehicle category');

    return this.prisma.vehicle.create({
      data: {
        make: dto.make,
        model: dto.model,
        year: dto.year,
        plateNumber: dto.plateNumber,
        categoryId: dto.categoryId,
        dailyRate: dto.dailyRate,
        hourlyRate: dto.hourlyRate,
        depositAmount: dto.depositAmount ?? 0,
        currency: dto.currency ?? 'RWF',
        location: dto.location,
        description: dto.description,
        maintenanceIntervalDays: dto.maintenanceIntervalDays,
      },
    });
  }

  async update(id: string, dto: UpdateVehicleDto) {
    await this.findOne(id);

    if (dto.categoryId) {
      const category = await this.prisma.vehicleCategory.findUnique({ where: { id: dto.categoryId } });
      if (!category) throw new BadRequestException('Unknown vehicle category');
    }

    return this.prisma.vehicle.update({
      where: { id },
      data: {
        ...(dto.make !== undefined ? { make: dto.make } : {}),
        ...(dto.model !== undefined ? { model: dto.model } : {}),
        ...(dto.year !== undefined ? { year: dto.year } : {}),
        ...(dto.plateNumber !== undefined ? { plateNumber: dto.plateNumber } : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.dailyRate !== undefined ? { dailyRate: dto.dailyRate } : {}),
        ...(dto.hourlyRate !== undefined ? { hourlyRate: dto.hourlyRate } : {}),
        ...(dto.depositAmount !== undefined ? { depositAmount: dto.depositAmount } : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
        ...(dto.location !== undefined ? { location: dto.location } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.maintenanceIntervalDays !== undefined ? { maintenanceIntervalDays: dto.maintenanceIntervalDays } : {}),
      },
    });
  }

  /** Vehicles are never hard-deleted (bookings reference them) — "removing" retires them from the fleet. */
  async retire(id: string) {
    await this.findOne(id);
    return this.prisma.vehicle.update({ where: { id }, data: { status: VehicleStatus.RETIRED } });
  }

  async addPhoto(vehicleId: string, url: string) {
    await this.findOne(vehicleId);
    const count = await this.prisma.vehiclePhoto.count({ where: { vehicleId } });
    return this.prisma.vehiclePhoto.create({ data: { vehicleId, url, position: count } });
  }

  async removePhoto(vehicleId: string, photoId: string) {
    const photo = await this.prisma.vehiclePhoto.findUnique({ where: { id: photoId } });
    if (!photo || photo.vehicleId !== vehicleId) {
      throw new NotFoundException('Photo not found for this vehicle');
    }
    await this.prisma.vehiclePhoto.delete({ where: { id: photoId } });
  }
}
