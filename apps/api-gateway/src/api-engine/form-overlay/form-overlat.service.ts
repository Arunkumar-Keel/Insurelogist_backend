import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  CreateFormOverlayDto,
  UpdateFormOverlayDto,
  DeleteFormOverlayDto,
  FormOverlayListDto,
} from '../dtos/form-overlay.dto';
import { FormOverlay } from '../interface/form-overlay.interface';

interface FormOverlayGrpc {
  CreateFormOverlay(
    data: CreateFormOverlayDto,
  ): Observable<{ form_overlay: FormOverlay }>;

  GetFormOverlay(
    data: { id: string },
  ): Observable<{ form_overlay: FormOverlay }>;

  ListFormOverlays(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    form_overlays: FormOverlay[];
    total_count: number;
    page: number;
    page_size: number;
  }>;

  UpdateFormOverlay(
    data: UpdateFormOverlayDto & { id: string },
  ): Observable<{ form_overlay: FormOverlay }>;

  DeleteFormOverlay(
    data: { ids: string[]; deleted_by?: string },
  ): Observable<{
    success: boolean;
    deleted_count: number;
    failed_ids: string[];
  }>;
}

@Injectable()
export class FormOverlayService implements OnModuleInit {
  private grpcService: FormOverlayGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormOverlayGrpc>('ApiEngineService');
  }

  async createFormOverlay(dto: CreateFormOverlayDto) {
    const response = await firstValueFrom(this.grpcService.CreateFormOverlay(dto));
    if (!response?.form_overlay) throw new Error('Invalid response from gRPC service');
    return response.form_overlay;
  }

  async getFormOverlay(id: string) {
    const response = await firstValueFrom(this.grpcService.GetFormOverlay({ id }));
    if (!response?.form_overlay) throw new Error('Invalid response from gRPC service');
    return response.form_overlay;
  }

  async listFormOverlays(pagination: FormOverlayListDto) {
    const filters: Record<string, string> = {};
    if (pagination.isActive !== undefined) filters.isActive = String(pagination.isActive);
    if (pagination.blueprintId) filters.blueprintId = pagination.blueprintId;
    if (pagination.iRegistryId) filters.iRegistryId = pagination.iRegistryId;
    if (pagination.apiVersion) filters.apiVersion = pagination.apiVersion;
    if (pagination.overlayType) filters.overlayType = pagination.overlayType;

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters,
    };

    console.log('Client - List request:', JSON.stringify(grpcPayload, null, 2));

    const response = await firstValueFrom(this.grpcService.ListFormOverlays(grpcPayload));
    if (!response)
      return { form_overlays: [], total_count: 0, page: grpcPayload.page, page_size: 0 };

    return {
      form_overlays: response.form_overlays,
      total_count: response.total_count,
      page: response.page,
      page_size: Math.ceil((response.total_count || 0) / grpcPayload.limit),
    };
  }

  async updateFormOverlay(dto: UpdateFormOverlayDto & { id: string }) {
    console.log('Client - Update request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(this.grpcService.UpdateFormOverlay(dto));
    if (!response?.form_overlay) throw new Error('Invalid response from gRPC service');
    return response.form_overlay;
  }

  async deleteFormOverlays(dto: DeleteFormOverlayDto) {
    console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(
      this.grpcService.DeleteFormOverlay({ ids: dto.ids, deleted_by: dto.deletedBy }),
    );
    if (!response) throw new Error('No response from gRPC service');
    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }
}
