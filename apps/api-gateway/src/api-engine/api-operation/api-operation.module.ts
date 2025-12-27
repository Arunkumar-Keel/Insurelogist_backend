import { Module } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { ApiOperationController } from './api-operation.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [ApiOperationController],
  providers: [ApiOperationService],
})
export class ApiOperationModule {}
