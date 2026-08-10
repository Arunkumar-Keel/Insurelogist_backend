import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { AppConfigModule } from '@app/config'; 
import { MotorInsuranceModule } from './motor-insurance/motor-insurance.module';
import { ApiGatewayController } from './api-gateway.controller';
import { ApiEngineModule } from './api-engine/api-engine.module';
import { AppLoggerModule } from '@app/shared/logger';
import { OrchestrationModule } from './orchestration/orchestration.module';
import { WorkFlowOrchestratorModule } from './orchestration/orchestrator/workFlowOrchestrator.module';
import { InsurelogistModule } from './insurelogist/insurelogist.module';
import { AuthModule } from './auth/auth.module';
import { MediaModule } from './common/media/media.module';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [
    AppConfigModule,
    MasterManagementModule,
    MotorInsuranceModule,
    OrchestrationModule,
    ApiEngineModule,
    AppLoggerModule,
    WorkFlowOrchestratorModule,
    InsurelogistModule,
    AuthModule,
    MediaModule,
    PaymentsModule,
  ],
  controllers: [ApiGatewayController],  
})
export class ApiGatewayModule {}
