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
import { TransformFnDictionaryModule } from './transform-fn-dictionary/transform-fn-dictionary.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'API_ENGINE',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MOTOR_API_ENGINE_HOST');
          const port = configService.get<string>("GRPC_MOTOR_API_ENGINE_PORT");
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
              package: "api_engine",
              protoPath: join(process.cwd(), "proto/api-engine.proto"),
              url,
              channelOptions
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
    TransformFnDictionaryModule
  ],
  exports: [
    ClientsModule,            
  ],
})
export class ApiEngineModule {}
