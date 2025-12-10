import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { FormTemplateController } from './form-template.controller';
import { FormTemplateService } from './form-template.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports: [GrpcModule,AuditModule],
  controllers: [FormTemplateController],
  providers: [FormTemplateService,PrismaService],
})
export class FormTemplateModule {}
