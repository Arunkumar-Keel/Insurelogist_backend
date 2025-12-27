import { Module } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { FieldDictionaryController } from './field-dictionary.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [FieldDictionaryController],
  providers: [FieldDictionaryService],
})
export class FieldDictionaryModule {}
