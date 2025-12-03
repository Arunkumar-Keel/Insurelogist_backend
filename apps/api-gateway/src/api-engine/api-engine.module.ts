import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { InsurerRegistryModule } from './insurer-registry/insurer-registery.module';
import { ApiengineKeyValueCategoryModule } from './apiengine-key-value-category/apiengine-key-value-category.module';
import { ApiEngineKeyValueStoreModule } from './api-engine-key-value-store/api-engine-key-value-store.module';
import { FieldDictionaryModule } from './field-dictionary/field-dictionary.module';
import { FieldmappingModule } from './fieldmapping/fieldmapping.module';
import { SchemaModule } from './schema/schema.module';
import { FormBluePrintModule } from './form-blue-print/form-blue-print-module';
import { InsurerOverlayModule } from './form-overlay/form-overlay-module';
import { SchemaOverlayModule } from './schema-overlay/schema-overlay.module';
import { SchemaDependencyModule } from './schema-dependency/schema-dependency.module';
import { SchemaBindingModule } from './schema-binding/schema-binding.module';
import { FormSectionModule } from './form-section/form-section-module';
import { FormTemplateModule } from './form-template/form-template.module';
import { FormUiSchemaModule } from './form-ui-schema/form-ui-schema.module';
import { formBindingModule } from './form-binding/form-binding.module';
import { ApiRegistryModule } from './api-registry/api-registry.module';
import { ApiEndpointsModule } from './api-endpoints/api-endpoints.module';
import { ApiOperationModule } from './api-operation/api-operation.module';
import { WorkflowBindingModule } from './workflow-binding/workflow-binding.module';
import { WorkflowStepFieldMappingModule } from './workflow-step-field-mapping/workflow-step-field-mapping.module';
import { WorkFlowDictionaryModule } from './workFlow-dictionary/workFlow-dictionary.module';
import { WorkFlowStepsModule } from './workFlow-steps/workFlow-steps.module';
import { WorkFlowStepDependencyModule } from './workFlow-stepDependency/workflow-step-dependency.module';
import { TransformFnDictionaryModule } from './transform-fn-dictionary/transform-fn-dictionary.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'API_ENGINE',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MOTOR_API_ENGINE_HOST');
          const port = configService.get<number>('GRPC_MOTOR_API_ENGINE_PORT');
          const url = `${host}:${port}`;                            

          return {
            transport: Transport.GRPC,
            options: {
              package: 'api_engine',
              protoPath: join(process.cwd(), 'proto/api-engine.proto'),
              url,
            },
          };
        },
      },
    ]),
    InsurerRegistryModule,
    ApiengineKeyValueCategoryModule,
    ApiEngineKeyValueStoreModule,
    FieldDictionaryModule,
    FieldmappingModule,
    SchemaModule,
    FormBluePrintModule,
    InsurerOverlayModule,
    SchemaOverlayModule,
    SchemaDependencyModule,
    SchemaBindingModule,
    FormSectionModule,
    FormTemplateModule,
    FormUiSchemaModule,
    formBindingModule,
    ApiRegistryModule,
    ApiEndpointsModule,
    ApiOperationModule,
    WorkflowBindingModule,
    WorkflowStepFieldMappingModule,
    WorkFlowDictionaryModule,
    WorkFlowStepsModule,
    WorkFlowStepDependencyModule,
    TransformFnDictionaryModule
  ],
  exports: [
    ClientsModule,            
  ],
})
export class ApiEngineModule {}
