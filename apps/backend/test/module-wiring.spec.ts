import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Compiles the full module graph (including the BookingsModule <-> PaymentsModule
 * forwardRef cycle) without touching a real database. `.compile()` resolves and
 * instantiates every provider but does not run onModuleInit, so PrismaService's
 * $connect() is never called — this only proves the DI wiring is sound.
 */
describe('AppModule wiring', () => {
  it('compiles the full provider graph, including the Bookings <-> Payments circular dependency', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    expect(moduleRef).toBeDefined();

    // ScheduleModule registers cron timers on instantiation — close the
    // module so they don't keep the Jest worker process alive after this test.
    await moduleRef.close();
  });
});
