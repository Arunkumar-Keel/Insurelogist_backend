import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';

@Module({
  imports: [
    MasterManagementModule,
  ],  
})
export class ApiGatewayModule {}
