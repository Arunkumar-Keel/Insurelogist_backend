
import { Controller, Post, Body } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { CreateWorkflowDto } from './dto/Orchestrator.dto';
import { OrchestratorService } from './workFlowOrchestrator.service';

@Controller()
export class OrchestratorController {
  constructor(private readonly workFlowOrchestratorSvc: OrchestratorService) {}

  @Post('orchestrator/workflow')
  @ApiOperation({ summary: 'create work Flow Orchestration' })
  @ApiResponse({
    status: 201, 
    description: ResponseMessages.WORKFLOWORCHESTRATOR.CREATESUCCESS,
    type: BaseResponse<any>,
  })
  async createWorkFlow(
@Body() dto: CreateWorkflowDto,
  ): Promise<BaseResponse<any>> {
    console.log('it is entered green', dto );
    
    const response = await this.workFlowOrchestratorSvc.createWorkFlowOrchestration(dto);

    return ResponseFactory.created(
      response,
      ResponseMessages.WORKFLOWORCHESTRATOR.CREATESUCCESS,
    );
  }
}
