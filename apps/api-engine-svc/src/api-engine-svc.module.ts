import { Module } from '@nestjs/common';
import { ApiEngineSvcController } from './api-engine-svc.controller';
import { ApiEngineSvcService } from './api-engine-svc.service';

@Module({
  imports: [],
  controllers: [ApiEngineSvcController],
  providers: [ApiEngineSvcService],
})
export class ApiEngineSvcModule {}
