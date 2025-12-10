import { Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
   imports:[GrpcModule,AuditModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService,PrismaService],
})
export class FieldmappingModule {}
