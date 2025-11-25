import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { FormBinding } from '../interface/form-binding.interface';
import { CreateFormBindingDto, ListFormBindingDto, UpdateFormBindingDto } from '../dtos/form-binding.dto';

interface FormBindingGrpc {
    CreateFormBinding(
        data: CreateFormBindingDto,
    ): Observable<{ formBinding: FormBinding }>;

    GetFormBinding(
        data: { id: string }
    ): Observable<{ formBinding: FormBinding }>;

    ListFormBinding(data: {
        page: number;
        limit: number;
        filters?: Record<string, string>;
    }): Observable<{
        items: FormBinding[];
        total: number;
        currentPage: number;
        totalPages: number;
    }>;

    UpdateFormBinding(
        data: UpdateFormBindingDto & { id: string },
    ): Observable<{ formBinding: FormBinding }>;

    DeleteFormBinding(
        data: { ids: string[] },
    ): Observable<any>;
}

@Injectable()
export class FormBindingService implements OnModuleInit {
    private grpcService: FormBindingGrpc;

    constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

    onModuleInit() {
        this.grpcService = this.client.getService<FormBindingGrpc>('ApiEngineService');
    }

    async createFormBinding(dto: CreateFormBindingDto) {
        const response = await firstValueFrom(this.grpcService.CreateFormBinding(dto));

        if (!response) {
            throw new Error('No response from gRPC service');
        }

        if (!response.formBinding) {
            throw new Error('Invalid response from gRPC service - formBinding not found');
        }

        return response.formBinding;
    }

    async getFormBinding(id: string) {
        const response = await firstValueFrom(this.grpcService.GetFormBinding({ id }));

        if (!response) {
            throw new Error('No response from gRPC service');
        }

        if (!response.formBinding) {
            console.error('Client - Invalid response structure:', response);
            throw new Error('Invalid response structure from gRPC service');
        }

        return response.formBinding;
    }

    async updateFormBinding(dto: UpdateFormBindingDto & { id: string }) {
        const response = await firstValueFrom(this.grpcService.UpdateFormBinding(dto));

        if (!response) {
            throw new Error('No response from gRPC service');
        }

        if (!response.formBinding) {
            throw new Error('Invalid response from gRPC service');
        }

        return response.formBinding;
    }

    async listformBindings(pagination: ListFormBindingDto) {
        const filtersMap: Record<string, string> = {};

        if (pagination.isActive !== undefined) {
            filtersMap.isActive = String(pagination.isActive);
        }

        if (pagination.templateId) {
            filtersMap.templateId = pagination.templateId;
        }

        if (pagination.workflowStepId) {
            filtersMap.workflowStepId = pagination.workflowStepId;
        }

        if (pagination.iRegistryId) {
            filtersMap.iRegistryId = pagination.iRegistryId;
        }

        if (pagination.environment) {
            filtersMap.environment = pagination.environment;
        }

        if (pagination.bindingKey) {
            filtersMap.bindingKey = pagination.bindingKey;
        }

        if (pagination.createdBy) {
            filtersMap.createdBy = pagination.createdBy;
        }

        if (pagination.updatedBy) {
            filtersMap.updatedBy = pagination.updatedBy;
        }

        if (pagination.sortBy) {
            filtersMap.sortBy = pagination.sortBy;
        }

        if (pagination.sortOrder) {
            filtersMap.sortOrder = pagination.sortOrder;
        }

        if (pagination.searchTerm) {
            filtersMap.searchTerm = pagination.searchTerm;
        }

        if (pagination.dropdown !== undefined) {
            filtersMap.dropdown = String(pagination.dropdown);
        }

        const grpcPayload = {
            page: pagination.page || 1,
            limit: pagination.limit || 10,
            filters: filtersMap,
        };

        const response = await firstValueFrom(
            this.grpcService.ListFormBinding(grpcPayload),
        );

        if (!response) {
            return {
                form_bindings: [],
                total_count: 0,
                page: grpcPayload.page,
                page_size: 0,
            };
        }

        return {
            form_bindings: response.items || [],
            total_count: response.total || 0,
            page: response.currentPage || grpcPayload.page,
            page_size: response.totalPages || Math.ceil((response.total || 0) / grpcPayload.limit),
        };
    }

    async deleteformBindings(dto: { ids: string[] }) {
        console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
        const response = await firstValueFrom(
            this.grpcService.DeleteFormBinding({
                ids: dto.ids
            })
        );

        return {
            success: true,
            deletedCount: dto.ids.length,
            failedIds: [],
        };
    }
}