import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';

@Controller()
export class WorkflowDictionaryGrpcController {
  constructor(private readonly workflowDictionaryService: WorkflowDictionaryService) {}

  @GrpcMethod('OrchestrationService', 'CreateWorkflowDictionary')
  async createWorkflowDictionary(data: any & { meta?: any }) {   
    const workflow_dictionary = await this.workflowDictionaryService.createWorkflowDictionary(data);
    return workflow_dictionary
  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowDictionary')
  async getWorkflowDictionary(payload: { id: string; meta?: any }) {
        const { id, meta } = payload;
    const workflow = await this.workflowDictionaryService.getWorkflowDictionary(id,meta);
    return  workflow
  }
   
    @GrpcMethod('ApiEngineService', 'GetWorkflowDefinition')
  async getWorkflowDefinition({ data }: { data: string }) {
    const workflowDefinition = await this.workflowDictionaryService.getWorkFlowDefinition(data);
    return  workflowDefinition
  }
  @GrpcMethod('OrchestrationService', 'UpdateWorkflowDictionary')
  async updateWorkflowDictionary(data: { id: string; meta?: any } & any) {
    const { id,meta, ...dto } = data;
    const workflow = await this.workflowDictionaryService.updateWorkflowDictionary(id, dto,meta);
    return  workflow
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowDictionaries')
async listWorkflowDictionaries(payload: any): Promise<{
  items: any[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}> {
  const {
    page = 1,
    limit = 10,
    code,
    gProductId,
    gSubProductId,
    iRegistryId,
    workflowCategoryId,
    version,
    isActive,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = payload;

  const filters: Record<string, any> = {};
  if (code) filters.code = code;
  if (gProductId) filters.gProductId = gProductId;
  if (gSubProductId) filters.gSubProductId = gSubProductId;
  if (iRegistryId) filters.iRegistryId = iRegistryId;
  if (workflowCategoryId) filters.workflowCategoryId = workflowCategoryId;
  if (version) filters.version = version;
  if (isActive !== undefined) filters.isActive = isActive;

  // Call the service
  const result = await this.workflowDictionaryService.listWorkflowDictionaries({
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });
  return {
    items: result.items,
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
  };
}


  @GrpcMethod('OrchestrationService', 'DeleteWorkflowDictionaries')
  async deleteWorkflowDictionaries(data: { ids: string[]; meta?: any }) {
    const result = await this.workflowDictionaryService.deleteWorkflowDictionaries(
      data.ids,
      data.meta
    );
    return result;
  }
}