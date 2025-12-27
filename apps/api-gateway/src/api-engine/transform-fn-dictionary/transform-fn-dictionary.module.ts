import { Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService],
})
export class TransformFnDictionaryModule {}
