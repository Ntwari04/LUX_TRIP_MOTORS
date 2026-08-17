import { Module } from '@nestjs/common';
import { FraudFlagsController, FraudSettingsController } from './fraud.controller';
import { FraudService } from './fraud.service';

@Module({
  controllers: [FraudSettingsController, FraudFlagsController],
  providers: [FraudService],
  exports: [FraudService],
})
export class FraudModule {}
