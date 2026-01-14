import { Module } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { ApiOperationController } from './api-operation.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [ApiOperationController],
  providers: [ApiOperationService],
})
export class ApiOperationModule {}
