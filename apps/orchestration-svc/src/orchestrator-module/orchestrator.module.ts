import { Module } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";

import { ApiCallHandlerModule } from "../handlers/api-call-handler/api-call-handler.module";
import { WorkflowOrchestratorGrpcController } from "./orchestrator.controller";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { StepExecutorService } from "./step-executor.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { TransformerModule, GrpcModule } from "@app/shared";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowExecutorService } from "./WorkflowExecutor.service";
import { DependencyEvaluationService } from "./dependency-evaluation.service";
import { WorkflowPublisher } from "./workflow.publisher";
import { WorkflowCompletionService } from "./workflow-completion.service";
import { VaahanModule } from "../handlers/vaahan-fetch-handler/vaahan.module";
import { PrepareContextHandler } from "../handlers/prepare-context-handler/prepare-context-handler.service";
import { WebhookHandlerService } from "./webhook.handler.service";
import { StoreDomainRecordHandler } from "../handlers/store-domain-record-handler/store-domain-record-handler.service";
import { UpdateDomainRecordHandler } from "../handlers/update-domain-record-handler/update-domain-record-handler.service";
import { ProposalValidationHandler } from "../handlers/proposal-validation-handler/proposal-validation-handler.service";
import { FormLoaderHandler } from "../handlers/form-loader-handler/form-loader-handler.service";
import { QuoteComparisonHandler } from "../handlers/quote-comparison-handler/quote-comparison.handler";
import { FileUploadModule } from "@app/shared/uploads/file-upload/file-upload.module";
import { WorkflowJourneyModule } from "../workflow-journey/workflow-journey.module";
import { OrchestrationAuditInterceptor } from "../interceptor/orchestration-audit.interceptor";
import { AuditModule } from "@app/shared/audit-log/audit.module";

import { HtmlFormGeneratorHandler } from "../handlers/html-form-handler/html-form-handler.service";
import { PdfGeneratorHandler } from "../handlers/pdf-generator-handler/pdf-generator-handler.service";
import { HealthPdfService } from "../handlers/pdf-generator-handler/health-pdf.service";
import { NotificationHandler } from "../handlers/notification-handler/notification-handler.service";
import { EmailModule } from "@app/shared/email/email.module";

@Module({
  imports: [
    WorkflowJourneyModule,
    FileUploadModule,
    GrpcValidationModule,
    ApiCallHandlerModule,
    VaahanModule,
    TransformerModule,
    GrpcModule,
    EmailModule,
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
    AuditModule
  ],
  controllers: [WorkflowOrchestratorGrpcController],
  providers: [
    OrchestrationAuditInterceptor,
    WorkflowOrchestratorService,
    StepExecutorService,
    WorkflowExecutorService,
    DependencyEvaluationService,
    PrismaService,
    WorkflowPublisher,
    WorkflowCompletionService,
    PrepareContextHandler,
    WebhookHandlerService,
    StoreDomainRecordHandler,
    UpdateDomainRecordHandler,
    ProposalValidationHandler,
    FormLoaderHandler,
    QuoteComparisonHandler,
    HtmlFormGeneratorHandler,
    HealthPdfService,
    PdfGeneratorHandler,
    NotificationHandler,
  ],
  exports: [
    WorkflowOrchestratorService,
    WorkflowCompletionService,
    WorkflowExecutorService,
    QuoteComparisonHandler,
    StepExecutorService,
    WebhookHandlerService,
  ],
})
export class WorkflowOrchestratorModule { }
