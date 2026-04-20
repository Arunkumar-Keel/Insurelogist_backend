import { Module } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";

import { ApiCallHandlerModule } from "../handlers/api-call-handler/api-call-handler.module";
import { WorkflowOrchestratorGrpcController } from "./orchestrator.controller";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { StepExecutorService } from "./step-executor.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { TransformerModule } from "@app/shared";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowExecutorService } from "./WorkflowExecutor.service";
import { DependencyEvaluationService } from "./dependency-evaluation.service";
import { WorkflowPublisher } from "./workflow.publisher";
import { WorkflowCompletionService } from "./workflow-completion.service";
import { VaahanModule } from "../handlers/vaahan-fetch-handler/vaahan.module";
import { PrepareContextHandler } from "../handlers/prepare-context-handler/prepare-context-handler.service";
import { WebhookHandlerService } from "./webhook.handler.service";

@Module({
  imports: [GrpcValidationModule, ApiCallHandlerModule, VaahanModule, TransformerModule,
    ClientsModule.registerAsync([
      {
        name: "WORKFLOW_QUEUE",
        inject: [ConfigService],
        useFactory: (config: ConfigService) => {
          const host = config.get<string>("RMQ_HOST", "localhost");
          const port = config.get<string>("RMQ_PORT", "5672");
          const user = config.get<string>("RMQ_USER", "guest");
          const password = config.get<string>("RMQ_PASSWORD", "guest");
          const queue = config.get<string>("WORKFLOW_QUEUE", "workflow_step_queue");

          return {
            transport: Transport.RMQ,
            options: {
              urls: [`amqp://${user}:${password}@${host}:${port}`],
              queue,
              queueOptions: {
                durable: true,
              },
              noAck: true,
              persistent: true,
              prefetchCount: 20,
            },
          };
        },
      },
    ]),
  ],
  controllers: [WorkflowOrchestratorGrpcController],
  providers: [
    WorkflowOrchestratorService,
    StepExecutorService,
    WorkflowExecutorService,
    DependencyEvaluationService,
    PrismaService,
    WorkflowPublisher,
    WorkflowCompletionService,
    PrepareContextHandler,
    WebhookHandlerService,
  ],
  exports: [WorkflowOrchestratorService, WorkflowCompletionService, WorkflowExecutorService],
})
export class WorkflowOrchestratorModule { }
