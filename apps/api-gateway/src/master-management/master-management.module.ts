import { Module } from '@nestjs/common';
import { MasterManagementController } from './master-management.controller';
import { MasterManagementService } from './master-management.service';

@Module({
  controllers: [MasterManagementController],
  providers: [MasterManagementService]
})
export class MasterManagementModule {}
