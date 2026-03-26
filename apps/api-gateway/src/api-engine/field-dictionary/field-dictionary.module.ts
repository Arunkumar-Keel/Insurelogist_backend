import { Module } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { FieldDictionaryController } from './field-dictionary.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FieldDictionaryController],
  providers: [FieldDictionaryService],
})
export class FieldDictionaryModule {}
