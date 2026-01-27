import { Module } from "@nestjs/common";

import { AppConfigModule } from "@app/config";
import { InsurerRegistryModule } from "./insurer_registry/insurer-registry.module";
import { PrismaService } from "./prisma-service/prisma.service";
import { ApiEngineKeyValueCategoryModule } from "./api-engine-key-value-category/api-engine-key-value-category.module";
import { ApiEngineKeyValueStoreModule } from "./api-engine-key-value-store/api-engine-key-value-store.module";
import { FieldDictionaryModule } from "./field-dictionary/field-dictionary.module";
import { FieldmappingModule } from "./fieldmapping/fieldmapping.module";
import { SchemaModule } from "./schema/schema.module";
import { FormBluePrintModule } from "./form-blue-print/form-blue-print-module";
import { FormOverLayModule } from "./form-overlay/form-overlay-model";
import { SchemaOverlayModule } from "./schema-overlay/schema-overlay.module";
import { SchemaDependencyModule } from "./schema-dependency/schema-dependency.module";
import { SchemaBindingModule } from "./schema-binding/schema-binding.module";
import { AppLoggerModule } from "@app/shared/logger";
import { FormSectionModule } from "./form-section/form-section-module";
import { FormTemplateModule } from "./form-template/form-template.module";
import { FormuiSchemaModule } from "./form-ui-schema/form-ui-schema.module";
import { FormBindingModule } from "./form-binding/form-binding.module";
import { ApiRegistryModule } from "./api-registry/api-registry.module";
import { ApiEndpointsModule } from "./api-endpoints/api-endpoints.module";
import { ApiOperationModule } from "./api-operation/api-operation.module";
import { TransformFnDictionaryModule } from "./transform-fn-dictionary/transform-fn-dictionary.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { PrismaModule } from "./prisma-service/prisma.module";

@Module({
  imports: [
    AppConfigModule,
    GrpcValidationModule,
    InsurerRegistryModule,
    ApiEngineKeyValueCategoryModule,
    ApiEngineKeyValueStoreModule,
    FieldDictionaryModule,
    FieldmappingModule,
    SchemaModule,
    FormBluePrintModule,
    FormOverLayModule,
    SchemaOverlayModule,
    SchemaDependencyModule,
    SchemaBindingModule,
    AppLoggerModule,
    FormSectionModule,
    FormTemplateModule,
    FormuiSchemaModule,
    FormBindingModule,
    ApiRegistryModule,
    ApiEndpointsModule,
    ApiOperationModule,
    TransformFnDictionaryModule,
    PrismaModule
  ],
  providers: [PrismaService],
})
export class ApiEngineSvcModule {}
