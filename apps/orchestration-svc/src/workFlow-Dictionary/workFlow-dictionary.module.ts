import { Module } from '@nestjs/common';
import { WorkflowDictionaryGrpcController } from './workFlow-dictionary.controller';
import {  WorkflowDictionaryService } from './workFlow-dictionary.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { PrismaService } from '../prisma/prisma.service';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowDictionaryGrpcController],
  providers: [WorkflowDictionaryService,PrismaService],
})
export class workFlowDictionaryModule {}
