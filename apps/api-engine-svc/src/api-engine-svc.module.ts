import { Module } from '@nestjs/common';

import { AppConfigModule } from '@app/config';
import { InsurerRegistryModule } from './insurer_registry/insurer-registry.module';
import { PrismaService } from './prisma-service/prisma.service';
import { GrpcModule } from '../../../libs/grpc/grpc-module';

@Module({
  imports: [
    AppConfigModule, 
    GrpcModule,
    InsurerRegistryModule,
  ],
  providers: [PrismaService],  
  
})
export class ApiEngineSvcModule {}
