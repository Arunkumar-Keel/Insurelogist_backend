import { Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService,PrismaService],
})
export class TransformFnDictionaryModule {}
