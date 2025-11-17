import { Module } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { FieldDictionaryController } from './field-dictionary.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
 imports:[GrpcModule,AuditModule],
  controllers: [FieldDictionaryController],
  providers: [FieldDictionaryService,PrismaService],
})
export class FieldDictionaryModule {}
