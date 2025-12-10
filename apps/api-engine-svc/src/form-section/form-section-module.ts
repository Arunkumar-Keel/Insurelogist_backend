import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { FormSectionController } from './form-section-controller';
import { FormSectionService } from './form-section-service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports: [GrpcModule,AuditModule],
  controllers: [FormSectionController],
  providers: [FormSectionService,PrismaService],
})
export class FormSectionModule {}
