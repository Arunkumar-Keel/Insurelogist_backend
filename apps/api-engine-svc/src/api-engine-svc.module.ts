import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
// import { InsurerRegistryModule } from './insurer_registry/insurer-registry.module';
import { PrismaService } from './prisma-service/prisma.service';
import { GrpcModule } from '../../../libs/grpc/grpc-module';
import { ApiEngineKeyValueCategoryModule } from './api-engine-key-value-category/api-engine-key-value-category.module';
import { ApiEngineKeyValueStoreModule } from './api-engine-key-value-store/api-engine-key-value-store.module';
import { FieldDictionaryModule } from './field-dictionary/field-dictionary.module';
import { FieldmappingModule } from './fieldmapping/fieldmapping.module';

@Module({
  imports: [
    AppConfigModule, 
    GrpcModule,
    // InsurerRegistryModule,
    ApiEngineKeyValueCategoryModule,
    ApiEngineKeyValueStoreModule,
    FieldDictionaryModule,
    FieldmappingModule,
  ],
  providers: [PrismaService],  
  
})
export class ApiEngineSvcModule {}
