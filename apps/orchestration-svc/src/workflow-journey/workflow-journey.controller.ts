import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowJourneyService } from './workflow-journey.service';

@Controller()
export class WorkflowJourneyController {
  constructor(private readonly service: WorkflowJourneyService) {}

  @GrpcMethod('OrchestrationService', 'GetNextWorkflowInJourney')
  async getNextWorkflowInJourney(data: {
    gProductId: string;
    currentWorkflowCode: string;
    gInsurerId?: string;
    gSubProductId?: string;
  }) {
    const journey = await this.service.getNextWorkflow(data);

    if (!journey) {
      return {
        success: false,
        message: `No next workflow in journey found for code: ${data.currentWorkflowCode}`,
        currentWorkflowCode: data.currentWorkflowCode,
        nextWorkflowCode: '',
        stageSequence: 0,
        gInsurerId: data.gInsurerId || null,
        gSubProductId: data.gSubProductId || null,
      };
    }

    return {
      success: true,
      message: 'Next workflow in journey resolved successfully',
      currentWorkflowCode: journey.currentWorkflowCode,
      nextWorkflowCode: journey.nextWorkflowCode,
      stageSequence: journey.stageSequence,
      gInsurerId: journey.gInsurerId || data.gInsurerId || null,
      gSubProductId: journey.gSubProductId || data.gSubProductId || null,
    };
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowJourneys')
  async listWorkflowJourneys(data: {
    page?: number;
    limit?: number;
    gProductId?: string;
    gInsurerId?: string;
    gSubProductId?: string;
    currentWorkflowCode?: string;
  }) {
    const res = await this.service.listJourneys(data);
    return {
      items: res.items.map((item) => ({
        id: item.id,
        gProductId: item.gProductId,
        gSubProductId: item.gSubProductId || '',
        gInsurerId: item.gInsurerId || '',
        currentWorkflowCode: item.currentWorkflowCode,
        nextWorkflowCode: item.nextWorkflowCode,
        stageSequence: item.stageSequence,
        transitionConditionJson: item.transitionCondition
          ? JSON.stringify(item.transitionCondition)
          : '',
        description: item.description || '',
        isActive: item.isActive,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      })),
      total: res.total,
      page: res.page,
      totalPages: res.totalPages,
    };
  }

  @GrpcMethod('OrchestrationService', 'CreateWorkflowJourney')
  async createWorkflowJourney(data: any) {
    const item = await this.service.createJourney(data);
    return {
      id: item.id,
      gProductId: item.gProductId,
      gSubProductId: item.gSubProductId || '',
      gInsurerId: item.gInsurerId || '',
      currentWorkflowCode: item.currentWorkflowCode,
      nextWorkflowCode: item.nextWorkflowCode,
      stageSequence: item.stageSequence,
      transitionConditionJson: item.transitionCondition
        ? JSON.stringify(item.transitionCondition)
        : '',
      description: item.description || '',
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  @GrpcMethod('OrchestrationService', 'UpdateWorkflowJourney')
  async updateWorkflowJourney(data: any) {
    const item = await this.service.updateJourney(data.id, data);
    return {
      id: item.id,
      gProductId: item.gProductId,
      gSubProductId: item.gSubProductId || '',
      gInsurerId: item.gInsurerId || '',
      currentWorkflowCode: item.currentWorkflowCode,
      nextWorkflowCode: item.nextWorkflowCode,
      stageSequence: item.stageSequence,
      transitionConditionJson: item.transitionCondition
        ? JSON.stringify(item.transitionCondition)
        : '',
      description: item.description || '',
      isActive: item.isActive,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  @GrpcMethod('OrchestrationService', 'DeleteWorkflowJourney')
  async deleteWorkflowJourney(data: { id: string }) {
    return this.service.deleteJourney(data.id);
  }
}
