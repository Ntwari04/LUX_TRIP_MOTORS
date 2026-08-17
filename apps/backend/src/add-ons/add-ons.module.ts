import { Module } from '@nestjs/common';
import { AddOnsAdminController, AddOnsPublicController } from './add-ons.controller';
import { AddOnsService } from './add-ons.service';

@Module({
  controllers: [AddOnsPublicController, AddOnsAdminController],
  providers: [AddOnsService],
  exports: [AddOnsService],
})
export class AddOnsModule {}
