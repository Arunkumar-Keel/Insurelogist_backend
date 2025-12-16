import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import {  ConfigService } from '@nestjs/config';
import { TransformModule } from './transform/transform.module';
import { WorkFlowDictionaryModule } from './workFlow-dictionary/workFlow-dictionary.module';
import { OrchestrationKeyValueStoreModule } from './orchestration-key-value-store/orchestration-key-value-store.module';
import { OrchestrationKeyValueCategoryModule } from './orchestration-key-value-category/orchestration-key-value-category.module';
import { WorkflowStepFieldMappingModule } from './workflow-step-field-mapping/workflow-step-field-mapping.module';
import { WorkflowBindingModule } from './workflow-binding/workflow-binding.module';
import { WorkFlowStepsModule } from './workFlow-steps/workFlow-steps.module';
import { WorkFlowStepDependencyModule } from './workFlow-stepDependency/workflow-step-dependency.module';
import { StatusModule } from './status/status.module';

@Module({
  imports: [
   
    ClientsModule.registerAsync([
      {
        name: 'ORCHESTRATION_SVC',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_ORCHESTRATION_SVC_HOST');
          const port = configService.get<string>("GRPC_ORCHESTRATION_SVC_PORT");
          const url = `${host}:${port}`;

          const channelOptions = {
            "grpc.keepalive_time_ms": 15000,
            "grpc.keepalive_timeout_ms": 5000,
            "grpc.keepalive_permit_without_calls": 1,
            "grpc.max_connection_idle_ms": 600000,
            "grpc.max_send_message_length": -1,
            "grpc.max_receive_message_length": -1,
          };

          return {
            transport: Transport.GRPC,
            options: {
              package: "orchestration_svc",
              protoPath: join(process.cwd(), "proto/orchestration.proto"),
              url,
              channelOptions
            },
          };
        },
      },
    ]),

    TransformModule,
    WorkFlowDictionaryModule,
    OrchestrationKeyValueStoreModule,
    OrchestrationKeyValueCategoryModule,
    WorkflowStepFieldMappingModule,
    WorkflowBindingModule,
    WorkFlowStepsModule,
    WorkFlowStepDependencyModule,
    StatusModule,
  ],
   exports: [
    ClientsModule,            
  ],
})
export class OrchestrationModule {}
