import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { AppConfigModule } from '@app/config'; 
import { MotorInsuranceModule } from './motor-insurance/motor-insurance.module';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiEngineModule } from './api-engine/api-engine.module';

@Module({
  imports: [
    AppConfigModule,
    MasterManagementModule,
    MotorInsuranceModule,
    ApiEngineModule
  ],
  controllers: [ApiGatewayController],  
})
export class ApiGatewayModule {}
