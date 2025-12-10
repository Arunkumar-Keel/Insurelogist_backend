import { Module } from '@nestjs/common';
import { WorkflowDictionaryGrpcController } from './workFlow-dictionary.controller';
import {  WorkflowDictionaryService } from './workFlow-dictionary.service';
import { PrismaService } from '../prisma/prisma.service';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowDictionaryGrpcController],
  providers: [WorkflowDictionaryService,PrismaService],
})
export class workFlowDictionaryModule {}
