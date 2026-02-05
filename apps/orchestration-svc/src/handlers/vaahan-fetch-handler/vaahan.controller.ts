import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { VaahanFetchHandler } from './vaahan.handler';
@Controller('vaahan')
export class VaanhanController {
  constructor(private readonly vaahanService: VaahanFetchHandler) {}

@GrpcMethod('OrchestrationService', 'CreateVaahan')
  async createVaahan (data: any & { meta?: any }) {
   const store = await this.vaahanService.handleWorkstep(data);
    return store
   
 }
}