import { Module } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { InsurerDistrictController } from './insurer-district.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[GrpcModule,AuditModule],
  controllers: [InsurerDistrictController],
  providers: [InsurerDistrictService,PrismaService],
})
export class InsurerDistrictModule {}
