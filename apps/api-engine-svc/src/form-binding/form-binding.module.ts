import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { FormBindingController } from './form-binding.controller';
import { FormBindingService } from './form-binding.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports: [GrpcModule, AuditModule],
  controllers: [FormBindingController],
  providers: [FormBindingService,PrismaService],
})
export class FormBindingModule {}
