import { Module } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { PrismaService } from '../prisma-service/prisma.service';

@Module({
  controllers: [TransformFnDictionaryController],
  providers: [TransformFnDictionaryService,PrismaService],
})
export class TransformFnDictionaryModule {}
