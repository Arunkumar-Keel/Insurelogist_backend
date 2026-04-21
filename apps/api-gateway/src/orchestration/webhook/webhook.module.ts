import { Module } from '@nestjs/common';
import { GenericWebhookController } from './generic-webhook.controller';
import { WebhookService } from './webhook.service';
import { WorkFlowOrchestratorModule } from '../orchestrator/workFlowOrchestrator.module';
import { TransformerModule } from '@app/shared';

@Module({
  imports: [WorkFlowOrchestratorModule, TransformerModule],
  controllers: [GenericWebhookController],
  providers: [WebhookService],
  exports: [WebhookService]
})
export class WebhookModule {}
