import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const superAdminEmail = process.env.SEED_SUPER_ADMIN_EMAIL ?? 'admin@luxtripmotors.example';
  const superAdminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'ChangeMe123!';

  const existingAdmin = await prisma.adminUser.findUnique({ where: { email: superAdminEmail } });
  if (!existingAdmin) {
    await prisma.adminUser.create({
      data: {
        fullName: 'Super Admin',
        email: superAdminEmail,
        passwordHash: await bcrypt.hash(superAdminPassword, 12),
        role: 'SUPER_ADMIN',
      },
    });
    console.log(`Seeded super admin: ${superAdminEmail} / ${superAdminPassword}`);
  }

  const categories = ['Economy', 'SUV', 'Luxury', 'Van'];
  for (const name of categories) {
    await prisma.vehicleCategory.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log(`Seeded vehicle categories: ${categories.join(', ')}`);

  const categoryRecords = await prisma.vehicleCategory.findMany({ where: { name: { in: categories } } });
  const categoryIdByName = Object.fromEntries(categoryRecords.map((c) => [c.name, c.id]));

  /**
   * Demo fleet. Photos are only attached where a genuinely matching placeholder photo exists in
   * /images (see apps/frontend/src/lib/placeholder-images.ts for the full disclosure on why
   * these are stock/placeholder images, not real Lux Trip Motors photography) — vehicles without
   * a plausible match (Corolla, Hiace) are seeded with no photos at all rather than an
   * implausible one, so the site shows an honest "no photo yet" state for them instead of a car
   * that doesn't look like the listing.
   */
  interface SeedVehicle {
    make: string;
    model: string;
    year: number;
    plateNumber: string;
    category: string;
    dailyRate: number;
    depositAmount: number;
    location: string;
    photos?: string[];
  }

  const seedVehicles: SeedVehicle[] = [
    { make: 'Toyota', model: 'Hiace', year: 2021, plateNumber: 'RAD 100 V', category: 'Van', dailyRate: 70000, depositAmount: 100000, location: 'Kigali' },
    {
      make: 'Porsche',
      model: '356',
      year: 1963,
      plateNumber: 'RAD 356 L',
      category: 'Luxury',
      dailyRate: 180000,
      depositAmount: 400000,
      location: 'Kigali',
      photos: ['/images/b773bbdf44936b2507f0eee9c4d93b52.jpg', '/images/ce6ea0815dd21888f95a7025025dfedd.jpg'],
    },
    {
      make: 'Mercedes-Benz',
      model: '300 SL',
      year: 1962,
      plateNumber: 'RAD 300 L',
      category: 'Luxury',
      dailyRate: 200000,
      depositAmount: 450000,
      location: 'Kigali',
      photos: ['/images/66ed6219ce04c0dabac072a6e857a411.jpg', '/images/ce6ea0815dd21888f95a7025025dfedd.jpg'],
    },
    {
      make: 'Cadillac',
      model: 'Eldorado',
      year: 1976,
      plateNumber: 'RAD 176 L',
      category: 'Luxury',
      dailyRate: 150000,
      depositAmount: 350000,
      location: 'Kigali',
      photos: ['/images/b98be40e6e6765a9970412cc068eed5d.jpg', '/images/ce6ea0815dd21888f95a7025025dfedd.jpg'],
    },
    {
      make: 'Jaguar',
      model: 'Mk VII',
      year: 1951,
      plateNumber: 'RAD 151 L',
      category: 'Luxury',
      dailyRate: 160000,
      depositAmount: 350000,
      location: 'Kigali',
      photos: ['/images/cc1e7d55e2d14a81d921366ee9dadd9e.jpg', '/images/ce6ea0815dd21888f95a7025025dfedd.jpg'],
    },
    {
      make: 'Mercedes-AMG',
      model: 'G63',
      year: 2024,
      plateNumber: 'RAD 263 S',
      category: 'SUV',
      dailyRate: 250000,
      depositAmount: 600000,
      location: 'Kigali',
      photos: ['/images/f55000783128daccb6fe212f41ea3c26.jpg'],
    },
  ];

  let vehiclesCreated = 0;
  for (const v of seedVehicles) {
    const existing = await prisma.vehicle.findUnique({ where: { plateNumber: v.plateNumber } });
    if (existing) continue;
    await prisma.vehicle.create({
      data: {
        make: v.make,
        model: v.model,
        year: v.year,
        plateNumber: v.plateNumber,
        categoryId: categoryIdByName[v.category],
        dailyRate: v.dailyRate,
        depositAmount: v.depositAmount,
        currency: 'RWF',
        location: v.location,
        status: 'ACTIVE',
        photos: v.photos ? { create: v.photos.map((url, position) => ({ url, position })) } : undefined,
      },
    });
    vehiclesCreated += 1;
  }
  console.log(`Seeded ${vehiclesCreated} demo vehicles (skipped any already present by plate number)`);

  const checklistItems = [
    'Exterior body condition',
    'Windshield / windows',
    'Tires condition',
    'Interior cleanliness',
    'Lights (head/tail/indicators)',
    'Spare tire & tools present',
  ];
  const existingChecklistCount = await prisma.inspectionChecklistItem.count();
  if (existingChecklistCount === 0) {
    await prisma.inspectionChecklistItem.createMany({
      data: checklistItems.map((label, index) => ({ label, sortOrder: index })),
    });
    console.log(`Seeded inspection checklist items: ${checklistItems.join(', ')}`);
  }

  await prisma.loyaltySettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton' }, // defaults: 1 point per 1000 RWF spent, 10 RWF/point, 50pt referral bonus
  });
  console.log('Seeded default loyalty program settings');

  const addOns: Array<{ name: string; pricingType: 'FLAT' | 'PER_DAY'; amount: number }> = [
    { name: 'Extra Driver', pricingType: 'FLAT', amount: 10000 },
    { name: 'GPS Navigation', pricingType: 'PER_DAY', amount: 2000 },
    { name: 'Child Seat', pricingType: 'PER_DAY', amount: 1500 },
    { name: 'Damage Waiver', pricingType: 'PER_DAY', amount: 5000 },
  ];
  for (const addOn of addOns) {
    await prisma.addOn.upsert({ where: { name: addOn.name }, update: {}, create: addOn });
  }
  console.log(`Seeded add-ons: ${addOns.map((a) => a.name).join(', ')}`);

  await prisma.fraudSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    // defaults: >5 booking attempts/60min or >3 failed payments/60min flags the booking for review
    create: { id: 'singleton' },
  });
  console.log('Seeded default fraud velocity-check settings');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
