import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { VehicleCategoriesController, VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

@Module({
  imports: [StorageModule],
  controllers: [VehicleCategoriesController, VehiclesController],
  providers: [VehiclesService],
  exports: [VehiclesService],
})
export class VehiclesModule {}
