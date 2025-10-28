import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
// import { InsurerRegistryModule } from './insurer_registry/insurer-registry.module';
import { PrismaService } from './prisma-service/prisma.service';
import { GrpcModule } from '../../../libs/grpc/grpc-module';
import { ApiEngineKeyValueCategoryModule } from './api-engine-key-value-category/api-engine-key-value-category.module';

@Module({
  imports: [
    AppConfigModule, 
    GrpcModule,
    // InsurerRegistryModule,
    ApiEngineKeyValueCategoryModule,
  ],
  providers: [PrismaService],  
  
})
export class ApiEngineSvcModule {}
