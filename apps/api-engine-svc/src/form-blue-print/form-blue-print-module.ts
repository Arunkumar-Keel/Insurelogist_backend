import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { FormBlueprintController } from './form-blue-print-controller';
import { FormBlueprintService } from './form-blue-print-service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports: [GrpcModule, AuditModule],
  controllers: [FormBlueprintController],
  providers: [FormBlueprintService,PrismaService],
})
export class FormBluePrintModule {}
