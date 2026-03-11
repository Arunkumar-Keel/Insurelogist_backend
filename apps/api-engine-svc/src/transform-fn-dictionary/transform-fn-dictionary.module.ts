import { Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService],
})
export class TransformFnDictionaryModule {}
