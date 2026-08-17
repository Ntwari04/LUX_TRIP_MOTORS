import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AddOnPricingType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddOnSelectionDto } from './dto/add-on-selection.dto';
import { CreateAddOnDto } from './dto/create-add-on.dto';
import { UpdateAddOnDto } from './dto/update-add-on.dto';

export interface ResolvedAddOnSelection {
  addOnId: string;
  nameSnapshot: string;
  pricingTypeSnapshot: AddOnPricingType;
  unitAmountSnapshot: number;
  quantity: number;
  totalAmount: number;
}

@Injectable()
export class AddOnsService {
  constructor(private prisma: PrismaService) {}

  listActive() {
    return this.prisma.addOn.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  listAllForAdmin() {
    return this.prisma.addOn.findMany({ orderBy: { name: 'asc' } });
  }

  createAddOn(dto: CreateAddOnDto) {
    return this.prisma.addOn.create({ data: dto });
  }

  async updateAddOn(id: string, dto: UpdateAddOnDto) {
    const addOn = await this.prisma.addOn.findUnique({ where: { id } });
    if (!addOn) throw new NotFoundException('Add-on not found');
    return this.prisma.addOn.update({ where: { id }, data: dto });
  }

  /**
   * Resolves a customer's requested add-ons into priced, snapshotted line items inside the
   * caller's booking transaction. Snapshotting the name/pricing at booking time means a later
   * catalog price change or deactivation never rewrites an already-created booking's totals.
   */
  async resolveSelections(
    tx: Prisma.TransactionClient,
    selections: AddOnSelectionDto[] | undefined,
    rentalDays: number,
  ): Promise<{ items: ResolvedAddOnSelection[]; totalAmount: number }> {
    if (!selections || selections.length === 0) {
      return { items: [], totalAmount: 0 };
    }

    const items: ResolvedAddOnSelection[] = [];
    let totalAmount = 0;

    for (const selection of selections) {
      const addOn = await tx.addOn.findUnique({ where: { id: selection.addOnId } });
      if (!addOn || !addOn.isActive) {
        throw new BadRequestException(`Add-on ${selection.addOnId} is not available`);
      }

      const quantity = selection.quantity ?? 1;
      const unitAmountSnapshot = Number(addOn.amount);
      const lineTotal =
        addOn.pricingType === AddOnPricingType.PER_DAY
          ? unitAmountSnapshot * quantity * rentalDays
          : unitAmountSnapshot * quantity;

      items.push({
        addOnId: addOn.id,
        nameSnapshot: addOn.name,
        pricingTypeSnapshot: addOn.pricingType,
        unitAmountSnapshot,
        quantity,
        totalAmount: lineTotal,
      });
      totalAmount += lineTotal;
    }

    return { items, totalAmount };
  }
}
