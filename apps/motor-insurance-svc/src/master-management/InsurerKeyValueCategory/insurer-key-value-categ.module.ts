import { Module } from '@nestjs/common';
import { InsurerKeyValueCategoryService } from './insurer-key-value-categ.service';
import { InsurerKeyValueCategoryController } from './insurer-key-value-categ.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';


@Module({
  imports: [GrpcModule,AuditModule],
  controllers: [ InsurerKeyValueCategoryController],
  providers: [InsurerKeyValueCategoryService, PrismaService]
})
export class MotorInsurerKeyValueCatModule {}
