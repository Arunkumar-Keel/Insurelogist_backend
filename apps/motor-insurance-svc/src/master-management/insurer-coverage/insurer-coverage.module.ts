import { Module } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { InsurerCoverageController } from './insurer-coverage.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[GrpcModule,AuditModule],
  controllers: [InsurerCoverageController],
  providers: [InsurerCoverageService,PrismaService],
})
export class InsurerCoverageModule {}
