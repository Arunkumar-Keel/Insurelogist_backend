import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  CreateFormBlueprintDto,
  UpdateFormBlueprintDto,
  DeleteFormBluePrintDto,
  formbluePrintListDto,
} from '../dtos/form-blue-print.dto';

import { FormBlueprintInterface } from '../interface/form-blue-print.interface';
interface FormBlueprintGrpc {
  CreateFormBlueprint(
    data: CreateFormBlueprintDto,
  ): Observable<{ form_blueprint: FormBlueprintInterface }>;

  GetFormBlueprint(
    data: { id: string },
  ): Observable<{ form_blueprint: FormBlueprintInterface }>;

  ListFormBlueprints(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    form_blueprints: FormBlueprintInterface[];
    total_count: number;
    page: number;
    page_size: number;
  }>;

  UpdateFormBlueprint(
    data: UpdateFormBlueprintDto & { id: string },
  ): Observable<{ form_blueprint: FormBlueprintInterface }>;

  DeleteFormBlueprint(
    data: { ids: string[]; deleted_by?: string },
  ): Observable<{
    success: boolean;
    deleted_count: number;
    failed_ids: string[];
  }>;
}

@Injectable()
export class FormBlueprintService implements OnModuleInit {
  private grpcService: FormBlueprintGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormBlueprintGrpc>('ApiEngineService');
  }

  async createFormBlueprint(dto: CreateFormBlueprintDto) {
    const response = await firstValueFrom(this.grpcService.CreateFormBlueprint(dto));
    if (!response?.form_blueprint) throw new Error('Invalid response from gRPC service');
    return response.form_blueprint;
  }

  async getFormBlueprint(id: string) {
    const response = await firstValueFrom(this.grpcService.GetFormBlueprint({ id }));
    if (!response?.form_blueprint) throw new Error('Invalid response from gRPC service');
    return response.form_blueprint;
  }

  async listFormBlueprints(pagination: formbluePrintListDto) {
    const filters: Record<string, string> = {};
    if (pagination.isActive !== undefined) filters.isActive = String(pagination.isActive);
    if (pagination.gProductId) filters.gProductId = pagination.gProductId;
    if (pagination.apiCategoryId) filters.apiCategoryId = pagination.apiCategoryId;

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters,
    };

    console.log('Client - List request:', JSON.stringify(grpcPayload, null, 2));

    const response = await firstValueFrom(this.grpcService.ListFormBlueprints(grpcPayload));
    if (!response)
      return { form_blueprints: [], total_count: 0, page: grpcPayload.page, page_size: 0 };

    return {
      form_blueprints: response.form_blueprints,
      total_count: response.total_count,
      page: response.page,
      page_size: Math.ceil((response.total_count || 0) / grpcPayload.limit),
    };
  }

  async updateFormBlueprint(dto: UpdateFormBlueprintDto & { id: string }) {
    console.log('Client - Update request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(this.grpcService.UpdateFormBlueprint(dto));
    if (!response?.form_blueprint) throw new Error('Invalid response from gRPC service');
    return response.form_blueprint;
  }

  async deleteFormBlueprints(dto: DeleteFormBluePrintDto) {
    console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(
      this.grpcService.DeleteFormBlueprint({ ids: dto.ids, deleted_by: 'user001' }),
    );
    if (!response) throw new Error('No response from gRPC service');
    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }
}
