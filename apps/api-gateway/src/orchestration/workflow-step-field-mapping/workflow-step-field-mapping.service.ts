import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { WorkflowStepFieldMapping } from './interface/workflow-step-field-mapping.interface';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateWorkflowStepFieldMappingDto, UpdateWorkflowStepFieldMappingDto } from './dto/workflow-step-field-mapping.dto';

interface IApiEngineServiceGrpc {

  createWorkflowStepFieldMapping(data: CreateWorkflowStepFieldMappingDto,meta?: Record<string, any>): Observable<WorkflowStepFieldMapping>;
  getWorkflowStepFieldMapping(data: { id: string,meta?: Record<string, any> }): Observable<WorkflowStepFieldMapping>;
  updateWorkflowStepFieldMapping(data: { id: string,meta?: Record<string, any> } & UpdateWorkflowStepFieldMappingDto): Observable<WorkflowStepFieldMapping>;
  deleteWorkflowStepFieldMapping(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listWorkflowStepFieldMapping(data: { page: number; limit: number }): Observable<{
      items: WorkflowStepFieldMapping[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;

}
@Injectable()
export class WorkflowStepFieldMappingService {
  private grpcService: IApiEngineServiceGrpc;
    
      constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IApiEngineServiceGrpc>('OrchestrationService');
      }
      async createWorkflowStepFieldMapping(dto: CreateWorkflowStepFieldMappingDto,meta?: Record<string, any>) {
           
   const payload = {
            ...dto,
            mappingConfig: JSON.stringify(dto.mappingConfig),
            meta

        };           return await firstValueFrom(this.grpcService.createWorkflowStepFieldMapping(payload));
         }
      
          async getWorkflowStepFieldMapping(id: string,meta?: Record<string, any>) {
           return await firstValueFrom(this.grpcService.getWorkflowStepFieldMapping({ id,meta }));
         }
      
          async updateWorkflowStepFieldMapping(dto: UpdateWorkflowStepFieldMappingDto & { id: string }, meta?: any) {
              const payload = {
            ...dto,
            mappingConfig: JSON.stringify(dto.mappingConfig),
            meta
        };
           return await firstValueFrom(this.grpcService.updateWorkflowStepFieldMapping(payload));
         }
      
          async deleteWorkflowStepFieldMapping(dto: DeleteDto,meta?: Record<string, any>) {
             return await firstValueFrom(
               this.grpcService.deleteWorkflowStepFieldMapping({ ids: dto.ids,meta }))
           }
      
        async listWorkflowStepFieldMapping(pagination: {
        page: number;
        limit: number;
        searchTerm?: string;
        dropdown?: boolean;
        filters?: Record<string, any>;
        sortBy?: string;
        sortOrder?: "asc" | "desc";
      }): Promise<{
        items: any[];
        total: number;
        currentPage: number;
        totalPages: number;
        limit: number;
      }> {
        const { page, limit, filters = {}, sortBy = "createdAt", sortOrder = "desc", ...rest } = pagination;
        const payload = {
          page,
          limit,
          ...filters,
          ...rest,
          sortBy,
          sortOrder,
        };
      
        const res: any = await firstValueFrom(
          this.grpcService.listWorkflowStepFieldMapping(payload)
        );
      
        const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
      
        return {
          items: res.items || [],
          total,
          currentPage: res.currentPage || page,
          totalPages: res.totalPages || Math.ceil(total / limit),
          limit,
        };
      }
      
}
