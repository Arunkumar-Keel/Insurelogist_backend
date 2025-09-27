import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { AppConfigModule } from '@app/config'; 

@Module({
  imports: [
    AppConfigModule,
    MasterManagementModule,
  ],  
})
export class ApiGatewayModule {}
