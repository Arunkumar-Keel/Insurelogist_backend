import { Controller } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralCoveragesDto, UpdateCoveragedto } from './dto/general-coverage.dto';

@Controller('general-coverage')
export class GeneralCoverageController {
  constructor(private readonly generalCoverageService: GeneralCoverageService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCoverage')
  async createGeneralCoverage(data: CreateGeneralCoveragesDto) {
    return this.generalCoverageService.createGeneralCoverage(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCoverageAll')
  async listGeneralCoverageAll(_: {}) {
    return this.generalCoverageService.listGeneralCoverageAll();
  }
  @GrpcMethod('MasterManagementService', 'GetGeneralCoverage')
  async getGeneralCoverage({ id }: { id: string }) {
    const coverage = await this.generalCoverageService.getGeneralCoverage(id);
    return { coverage };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCoverage')
  async listGeneralCoverage(dto: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.generalCoverageService.listGeneralCoverage(dto.page || 1, dto.limit || 10, {
      name: dto.name,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralCoverage')
  async updateGeneralCoverage(data: { id: string } & UpdateCoveragedto) {
    const { id, ...dto } = data;
    return this.generalCoverageService.updateGeneralCoverage(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCoverage')
  deleteGeneralCoverage(data: { id: string }) {
    this.generalCoverageService.deleteGeneralCoverage(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'GeneralCoverageSearch')
  async GeneralCoverageSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.generalCoverageService.GeneralCoverageSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }
}
