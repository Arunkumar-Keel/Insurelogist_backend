import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { TransformService } from './transform.service';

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
         const result = await this.transformService.transformData(
      internalData,
      mappings
    );

    return { result };
  }
}
