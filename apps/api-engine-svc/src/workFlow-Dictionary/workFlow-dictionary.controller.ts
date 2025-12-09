import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';

@Controller()
export class WorkflowDictionaryGrpcController {
  constructor(private readonly workflowDictionaryService: WorkflowDictionaryService) {}

  @GrpcMethod('ApiEngineService', 'CreateWorkflowDictionary')
  async createWorkflowDictionary(data: any) {    
    const workflow = await this.workflowDictionaryService.createWorkflowDictionary(data);
    return  workflow 
  }

  @GrpcMethod('ApiEngineService', 'GetWorkflowDictionary')
  async getWorkflowDictionary({ id }: { id: string }) {
    const workflow = await this.workflowDictionaryService.getWorkflowDictionary(id);
    return  workflow
  }
   
    @GrpcMethod('ApiEngineService', 'GetWorkflowDefinition')
  async getWorkflowDefinition({ data }: { data: string }) {
    const workflowDefinition = await this.workflowDictionaryService.getWorkFlowDefinition(data);
    return  workflowDefinition
  }
  @GrpcMethod('ApiEngineService', 'UpdateWorkflowDictionary')
  async updateWorkflowDictionary(data: any) {
    const { id, ...dto } = data;
    const workflow = await this.workflowDictionaryService.updateWorkflowDictionary(id, dto);
    console.log('workflowworkflow',workflow);
    
    return  workflow
  }

  @GrpcMethod('ApiEngineService', 'ListWorkflowDictionaries')
  async listWorkflowDictionaries(payload: any) {
    const result = await this.workflowDictionaryService.listWorkflowDictionaries(payload);
    return {
      workflow_dictionaries: result.items,
      total_count: result.total,
      page: result.page,
      page_size: result.totalPages,
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteWorkflowDictionaries')
  async deleteWorkflowDictionaries(data: { ids: string[]; deleted_by?: string }) {
    const result = await this.workflowDictionaryService.deleteWorkflowDictionaries(
      data.ids,
      data.deleted_by,
    );
    return result;
  }
}