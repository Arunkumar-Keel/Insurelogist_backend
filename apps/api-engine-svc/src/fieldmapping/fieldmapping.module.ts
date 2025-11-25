import { Module } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { FieldmappingController } from './fieldmapping.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
   imports:[GrpcModule,AuditModule],
  controllers: [FieldmappingController],
  providers: [FieldmappingService,PrismaService],
})
export class FieldmappingModule {}
