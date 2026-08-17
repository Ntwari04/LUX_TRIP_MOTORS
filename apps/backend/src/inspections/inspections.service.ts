import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChecklistItemDto } from './dto/create-checklist-item.dto';
import { CreateInspectionRecordDto } from './dto/create-inspection-record.dto';

@Injectable()
export class InspectionsService {
  constructor(private prisma: PrismaService) {}

  // ---------- Checklist template (admin-configurable) ----------

  listChecklistItems() {
    return this.prisma.inspectionChecklistItem.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  createChecklistItem(dto: CreateChecklistItemDto) {
    return this.prisma.inspectionChecklistItem.create({
      data: { label: dto.label, sortOrder: dto.sortOrder ?? 0 },
    });
  }

  async deleteChecklistItem(id: string) {
    const item = await this.prisma.inspectionChecklistItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Checklist item not found');
    await this.prisma.inspectionChecklistItem.delete({ where: { id } });
  }

  // ---------- Inspection records (check-in / check-out) ----------

  async createRecord(bookingId: string, adminId: string, dto: CreateInspectionRecordDto) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');

    return this.prisma.inspectionRecord.create({
      data: {
        bookingId,
        type: dto.type,
        performedByAdminId: adminId,
        odometerReading: dto.odometerReading,
        fuelLevelPercent: dto.fuelLevelPercent,
        notes: dto.notes,
        items: dto.items as unknown as object,
        photos: dto.photoUrls?.length ? { create: dto.photoUrls.map((url) => ({ url })) } : undefined,
      },
      include: { photos: true },
    });
  }

  async listForBooking(bookingId: string) {
    return this.prisma.inspectionRecord.findMany({
      where: { bookingId },
      include: { photos: true, performedByAdmin: { select: { fullName: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }
}
