import { Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';

@Module({
   imports:[GrpcModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService,PrismaService],
})
export class FieldmappingModule {}
