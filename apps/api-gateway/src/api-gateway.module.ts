import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { AppConfigModule } from '@app/config'; 
import { MotorInsuranceModule } from './motor-insurance/motor-insurance.module';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiEngineModule } from './api-engine/api-engine.module';
import { SchemaModule } from './api-engine/schema/schema.module';
import { AppLoggerModule } from '@app/shared/logger';
import { OrchestrationModule } from './orchestration/orchestration.module';
import { WorkFlowOrchestratorModule } from './orchestration/orchestrator/workFlowOrchestrator.module';
import { InsurelogistModule } from './insurelogist/insurelogist.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    AppConfigModule,
    MasterManagementModule,
    MotorInsuranceModule,
    OrchestrationModule,
    ApiEngineModule,
    SchemaModule,
    AppLoggerModule,
    WorkFlowOrchestratorModule,
    InsurelogistModule,
    AuthModule
  ],
  controllers: [ApiGatewayController],  
})
export class ApiGatewayModule {}
