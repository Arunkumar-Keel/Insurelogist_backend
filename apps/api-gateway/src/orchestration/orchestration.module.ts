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

@Module({
  imports: [
   
    ClientsModule.registerAsync([
      {
        name: 'ORCHESTRATION_SVC',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_ORCHESTRATION_SVC_HOST');
          const port = configService.get<number>('GRPC_ORCHESTRATION_SVC_PORT');
          const url = `${host}:${port}`;

          return {
            transport: Transport.GRPC,
            options: {
              package: 'orchestration_svc',
              protoPath: join(process.cwd(), 'proto/orchestration.proto'),
              url,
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
  ],
   exports: [
    ClientsModule,            
  ],
})
export class OrchestrationModule {}
