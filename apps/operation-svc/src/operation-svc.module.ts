import { Module } from '@nestjs/common';
import { OperationSvcController } from './operation-svc.controller';
import { OperationSvcService } from './operation-svc.service';

@Module({
  imports: [],
  controllers: [OperationSvcController],
  providers: [OperationSvcService],
})
export class OperationSvcModule {}
