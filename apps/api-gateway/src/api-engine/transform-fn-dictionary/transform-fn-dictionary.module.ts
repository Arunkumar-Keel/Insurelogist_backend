import { Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService],
})
export class TransformFnDictionaryModule {}
