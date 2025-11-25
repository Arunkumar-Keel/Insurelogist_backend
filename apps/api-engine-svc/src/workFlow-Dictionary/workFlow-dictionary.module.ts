import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { WorkflowDictionaryGrpcController } from './workFlow-dictionary.controller';
import {  WorkflowDictionaryService } from './workFlow-dictionary.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [WorkflowDictionaryGrpcController],
  providers: [WorkflowDictionaryService,PrismaService],
})
export class workFlowDictionaryModule {}
