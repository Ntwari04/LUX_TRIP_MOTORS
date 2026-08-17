import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BookingSource, RentalType, VehicleStatus } from '@prisma/client';
import { BookingsService } from './bookings.service';

describe('BookingsService.createBooking (availability check)', () => {
  const vehicle = {
    id: 'vehicle-1',
    status: VehicleStatus.ACTIVE,
    dailyRate: 50000,
    hourlyRate: 8000,
    depositAmount: 20000,
    currency: 'RWF',
  };

  let tx: any;
  let prisma: any;
  let config: any;
  let service: BookingsService;

  const now = Date.now();
  const createDto = {
    vehicleId: 'vehicle-1',
    rentalType: RentalType.DAILY,
    startAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    endAt: new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString(),
    pickupLocation: 'Kigali Downtown',
    returnLocation: 'Kigali Downtown',
    driverFullName: 'Jane Renter',
    driverPhone: '+250788000123',
  };

  beforeEach(() => {
    tx = {
      vehicle: { findUnique: jest.fn().mockResolvedValue(vehicle) },
      booking: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'booking-1', ...data })),
      },
      bookingAddOn: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };

    prisma = {
      $transaction: jest.fn().mockImplementation((cb: any) => cb(tx)),
      lockVehicleForBooking: jest.fn().mockResolvedValue(undefined),
    };

    config = { get: jest.fn().mockReturnValue(30) };

    const pricingService: any = {
      resolveEffectiveDailyRate: jest.fn().mockImplementation((_tx: any, v: any) => Promise.resolve(Number(v.dailyRate))),
      calculateLongRentalDiscount: jest.fn().mockResolvedValue(0),
      redeemCoupon: jest.fn(),
    };

    const loyaltyService: any = { redeemPoints: jest.fn() };
    const addOnsService: any = { resolveSelections: jest.fn().mockResolvedValue({ items: [], totalAmount: 0 }) };
    const fraudService: any = { checkBookingVelocity: jest.fn().mockResolvedValue(false) };

    service = new BookingsService(
      prisma,
      {} as any,
      {} as any,
      config,
      pricingService,
      loyaltyService,
      addOnsService,
      fraudService,
      {} as any,
      { getPercent: jest.fn().mockResolvedValue(30) } as any,
      {} as any,
    );
  });

  it('acquires the per-vehicle advisory lock before checking for conflicts', async () => {
    await service.createBooking('customer-1', createDto as any);

    expect(prisma.lockVehicleForBooking).toHaveBeenCalledWith(tx, 'vehicle-1');
    expect(tx.booking.findFirst).toHaveBeenCalled();
  });

  it('creates the booking with computed rental/deposit/total amounts when no conflict exists', async () => {
    await service.createBooking('customer-1', createDto as any);

    expect(tx.booking.create).toHaveBeenCalledTimes(1);
    const created = tx.booking.create.mock.calls[0][0].data;
    expect(created.source).toBe(BookingSource.CUSTOMER_ONLINE);
    expect(created.rentalAmount).toBe(100000); // 2 days * 50000
    expect(created.depositAmount).toBe(20000);
    expect(created.totalAmount).toBe(120000);
  });

  it('rejects a booking that overlaps an existing active booking for the same vehicle (no double-booking)', async () => {
    tx.booking.findFirst.mockResolvedValue({ id: 'existing-booking' });

    await expect(service.createBooking('customer-1', createDto as any)).rejects.toBeInstanceOf(ConflictException);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects booking a vehicle that is not ACTIVE (e.g. in maintenance)', async () => {
    tx.vehicle.findUnique.mockResolvedValue({ ...vehicle, status: VehicleStatus.MAINTENANCE });

    await expect(service.createBooking('customer-1', createDto as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects booking an unknown vehicle', async () => {
    tx.vehicle.findUnique.mockResolvedValue(null);

    await expect(service.createBooking('customer-1', createDto as any)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a booking where startAt is not before endAt', async () => {
    const badDto = { ...createDto, startAt: createDto.endAt, endAt: createDto.startAt };

    await expect(service.createBooking('customer-1', badDto as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
