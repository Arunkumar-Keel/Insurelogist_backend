import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerRegistryInterface } from '../interface/insurer-registry.interface';
import { CreateInsurerRegistryDto, DeleteInsurerRegistryDto, ListInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-rigistry.dto';

interface InsurerRegistryGrpc {
  CreateInsurerRegistry(
    data: CreateInsurerRegistryDto,
  ): Observable<{ insurer_registry: InsurerRegistryInterface }>;

  GetInsurerRegistry(
    data: { id: string }
  ): Observable<{ insurer_registry: InsurerRegistryInterface }>;

  ListInsurerRegistries(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    insurer_registries: InsurerRegistryInterface[];
    total_count: number;
    page: number;
    page_size: number;
  }>;

  UpdateInsurerRegistry(
    data: UpdateInsurerRegistryDto & { id: string },
  ): Observable<{ insurer_registry: InsurerRegistryInterface }>;

  DeleteInsurerRegistry(
    data: { ids: string[]; deleted_by?: string },
  ): Observable<{
    success: boolean;
    deleted_count: number;
    failed_ids: string[];
  }>;
}

@Injectable()
export class InsurerRegistryService implements OnModuleInit {
  private grpcService: InsurerRegistryGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsurerRegistryGrpc>('ApiEngineService');
  }

  async createInsurerRegistry(dto: CreateInsurerRegistryDto) {
    console.log('Client - Create request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(this.grpcService.CreateInsurerRegistry(dto));
    console.log('Client - Create response:', JSON.stringify(response, null, 2));
    
    // Add validation
    if (!response || !response.insurer_registry) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.insurer_registry;
  }

  async getInsurerRegistry(id: string) {
    console.log('Client - Get request:', id);
    
    const response = await firstValueFrom(this.grpcService.GetInsurerRegistry({ id }));
    
    // Detailed validation
    if (!response) {
      console.error('Client - Response is null/undefined');
      throw new Error('No response from gRPC service');
    }
    
    if (!response.insurer_registry) {
      throw new Error('Invalid response structure from gRPC service');
    }
    
    return response.insurer_registry;
  }

  async updateInsurerRegistry(dto: UpdateInsurerRegistryDto & { id: string }) {
    console.log('Client - Update request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(this.grpcService.UpdateInsurerRegistry(dto));
    console.log('Client - Update response:', JSON.stringify(response, null, 2));
    
    if (!response || !response.insurer_registry) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.insurer_registry;
  }

  async listInsurerRegistries(pagination: ListInsurerRegistryDto) {
    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined) {
      filtersMap.isActive = String(pagination.isActive);
    }

    if (pagination.gInsurerId) {
      filtersMap.gInsurerId = pagination.gInsurerId;
    }

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    console.log('Client - List request:', JSON.stringify(grpcPayload, null, 2));

    const response = await firstValueFrom(
      this.grpcService.ListInsurerRegistries(grpcPayload),
    );    
    
    if (!response) {
      return {
        insurer_registries: [],
        total_count: 0,
        page: grpcPayload.page,
        page_size: 0,
      };
    }

    return {
      insurer_registries: response.insurer_registries,
      total_count: response.total_count,
      page: response.page ,
      page_size: Math.ceil((response.total_count || 0) / grpcPayload.limit),
    };
  }

  async deleteInsurerRegistries(dto: DeleteInsurerRegistryDto) {
    console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(
      this.grpcService.DeleteInsurerRegistry({ 
        ids: dto.ids,
        deleted_by: 'user001' 
      })
    );
    console.log('Client - Delete response:', JSON.stringify(response, null, 2));
    
    if (!response) {
      console.error('Client - Response is null/undefined');
      throw new Error('No response from gRPC service');
    }
    
    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }
}