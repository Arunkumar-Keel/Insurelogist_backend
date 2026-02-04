// import { Controller } from '@nestjs/common';
// import { GrpcMethod } from '@nestjs/microservices';
// import { VaanganFetchHandler } from './vaangan.handler';
// @Controller('vaahan')
// export class VaanhanController {
//   constructor(private readonly statusService: VaanganFetchHandler) {}

//  @GrpcMethod('OrchestrationService', 'GetStatus')
//   async getStatus(data: any & { meta?: any }) {
//    const store = await this.statusService.handleWorkstep(data);
//     return store
   
//  }
// }