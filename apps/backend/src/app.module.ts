import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './auth/auth.module';
import { CustomersModule } from './customers/customers.module';
import { AdminUsersModule } from './admin-users/admin-users.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { BookingsModule } from './bookings/bookings.module';
import { PaymentsModule } from './payments/payments.module';
import { NotificationsModule } from './notifications/notifications.module';
import { StorageModule } from './storage/storage.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { PricingModule } from './pricing/pricing.module';
import { InspectionsModule } from './inspections/inspections.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { AddOnsModule } from './add-ons/add-ons.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { CurrencyModule } from './currency/currency.module';
import { FraudModule } from './fraud/fraud.module';
import { DataPrivacyModule } from './data-privacy/data-privacy.module';
import { AdvancePaymentModule } from './advance-payment/advance-payment.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    ScheduleModule.forRoot(),
    PrismaModule,
    NotificationsModule,
    StorageModule,
    AuthModule,
    CustomersModule,
    AdminUsersModule,
    VehiclesModule,
    BookingsModule,
    PaymentsModule,
    DashboardModule,
    ReportsModule,
    PricingModule,
    InspectionsModule,
    LoyaltyModule,
    AddOnsModule,
    AnalyticsModule,
    CurrencyModule,
    FraudModule,
    DataPrivacyModule,
    AdvancePaymentModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
