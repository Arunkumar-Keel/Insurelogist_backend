import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { GeneralMasterService } from './general-master.service';

@Controller('general-master')
export class GeneralMasterController {
  constructor(private readonly generalMasterService: GeneralMasterService) {}

  @GrpcMethod('MasterManagementService', 'ListGeneralFeatureMaster')
  async listGeneralFeatureMaster(data: {
    page?: number;
    limit?: number;
    gProductId?: string;
    categoryId?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.generalMasterService.listGeneralFeatureMaster(data);
  }
}
