import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { FormUiSchemaController } from './form-ui-schema.controller';
import { FormUiSchemaService } from './form-ui-schema.service';

@Module({
    imports: [GrpcModule,AuditModule],
  controllers: [FormUiSchemaController],
  providers: [FormUiSchemaService,PrismaService],
})
export class FormuiSchemaModule {}
