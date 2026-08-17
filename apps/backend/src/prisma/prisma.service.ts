import { INestApplication, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => {
      await app.close();
    });
  }

  /**
   * Postgres session-level advisory lock scoped to a single transaction
   * (auto-released on commit/rollback). Used to serialize booking creation
   * per vehicle so two concurrent requests can never both pass the
   * overlap check for the same vehicle.
   */
  async lockVehicleForBooking(tx: Prisma.TransactionClient, vehicleId: string) {
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', vehicleId);
  }
}
