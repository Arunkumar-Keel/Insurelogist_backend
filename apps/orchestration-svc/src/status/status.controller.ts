import { Controller } from '@nestjs/common';
import { StatusService } from './status.service';
import { GrpcMethod } from '@nestjs/microservices';
@Controller('status')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

 @GrpcMethod('OrchestrationService', 'GetStatus')
  async getStatus(data: { id: string;meta?: any }) {
   const store = await this.statusService.getStatus(data.id,data.meta);
    return store
   
 }
}
