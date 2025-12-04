import { Controller } from '@nestjs/common';
import { TransformService } from './transform.handler';
import { GrpcMethod } from '@nestjs/microservices';

@Controller()
export class TransformController {
  constructor(private readonly transformService: TransformService) {}

  /**
   * GRPC METHOD
   * Service: MasterManagementService
   * Method: TransformData
   */
  @GrpcMethod('OrchestrationService', 'TransformData')
  async transformData(request: any) {
    const { internalData, mappings } = request;
     
console.log(request,"knjjnjnjn")
    const result = await this.transformService.transformInternalToExternal(
      internalData,
      mappings
    );

    return { result };
  }
}
