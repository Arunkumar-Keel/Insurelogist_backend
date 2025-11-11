import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormOverlayService } from './form-overlay-service';
import { CreateFormOverlayDto, UpdateFormOverlayDto } from '../dtos/form-overlay.dto';

@Controller('form-overlay')
export class FormOverlayController {
  constructor(private readonly formOverlayService: FormOverlayService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormOverlay')
  async createFormOverlay(data: CreateFormOverlayDto) {
    const create = await this.formOverlayService.createFormOverlay(data);
    console.log('Server - Service returned:', JSON.stringify(create, null, 2));
    return { form_overlay: create };
  }

  @GrpcMethod('ApiEngineService', 'GetFormOverlay')
  async getFormOverlay(data: { id: string }) {
    const getById = await this.formOverlayService.getFormOverlay(data.id);
    return { form_overlay: getById };
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormOverlay')
  async updateFormOverlay(data: { id: string } & UpdateFormOverlayDto) {
    const update = await this.formOverlayService.updateFormOverlay(data);
    return { form_overlay: update };
  }

  @GrpcMethod('ApiEngineService', 'ListFormOverlays')
  async listFormOverlays(data: { page: number; limit: number; filters?: Record<string, string> }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};

    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      blueprintId: filterMap.blueprintId,
      iRegistryId: filterMap.iRegistryId,
      apiVersion: filterMap.apiVersion,
      overlayType: filterMap.overlayType,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
    };

    const result = await this.formOverlayService.listFormOverlays(servicePayload);

    return {
      form_overlays: result.items,
      total_count: result.totalItems,
      page: result.currentPage,
      page_size: result.totalPages,
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormOverlay')
  async deleteFormOverlay(data: { ids: string[]; deleted_by?: string }) {
    const result = await this.formOverlayService.deleteFormOverlays(data.ids, data.deleted_by);
    return {
      success: result.deletedIds.length > 0,
      deleted_count: result.deletedIds.length,
      failed_ids: [],
    };
  }
}
