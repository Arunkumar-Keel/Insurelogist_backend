import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerCoverageService } from './insurer-coverage.service';
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';

@Controller('insurer-coverage')
export class InsurerCoverageController {
  constructor(private readonly insurerCoverageService: InsurerCoverageService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCoverage')
  async createInsurerCoverage(data: CreateInsurerCoverageDto) {
    return this.insurerCoverageService.createInsurerCoverage(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerCoverage')
  async getInsurerCoverage({ id }: { id: string }) {
    const coverage = await this.insurerCoverageService.getInsurerCoverage(id);
    return { coverage };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerCoverage')
  async listInsurerCoverage(data: {
    page?: number;
    limit?: number;
    isActive?: boolean;
    isDeleted?: boolean;
    gInsurerId?: string;
    gCoverageTypeId?: string;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      isActive,
      isDeleted,
      gInsurerId,
      gCoverageTypeId,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      dropdown = false,
    } = data;

    const filters = { isActive, isDeleted, gInsurerId, gCoverageTypeId };

    const result = await this.insurerCoverageService.listInsurerCoverage(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    );

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCoverage')
  async updateInsurerCoverage(data: { id: string } & UpdateInsurerCoverageDto) {
    const { id, ...dto } = data;
    return this.insurerCoverageService.updateInsurerCoverage(id, dto);
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCoverage')
  async deleteInsurerCoverage(data: { ids: string[] }) {
    return this.insurerCoverageService.deleteInsurerCoverage(data.ids);
  }
}
