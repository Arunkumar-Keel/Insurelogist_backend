import { Controller, Post, Body, ValidationPipe } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { OrchestratorService } from './workFlowOrchestrator.service';
import { CreateWorkflowDto } from './dto/Orchestrator.dto';

@ApiTags('Orchestrator')
@Controller('orchestrator')
export class OrchestratorController {
  constructor(private readonly workFlowOrchestratorSvc: OrchestratorService) {}

  @Post('workflow')
  @ApiOperation({ 
    summary: 'Execute workflow orchestration',
    description: 'Creates and executes a workflow based on the workflow code. Can be customized per insurer and tracked by entity.'
  })
  @ApiResponse({
    status: 201,
    description: 'Workflow execution initiated successfully',
    type: BaseResponse<any>,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: 404,
    description: 'Workflow definition not found',
  })
  async createWorkFlow(
    @Body(new ValidationPipe({ transform: true })) dto: CreateWorkflowDto,
  ): Promise<BaseResponse<any>> {
    // Validate entityId is provided when entityType is provided
    if (dto.entityType && !dto.entityId) {
      return ResponseFactory.validationError(
        [{ 
          code: 'ENTITY_ID_REQUIRED', 
          message: 'entityId is required when entityType is provided' 
        }],
        'Invalid request data'
      );
    }

    const response = await this.workFlowOrchestratorSvc.createWorkFlowOrchestration(dto);

    return ResponseFactory.created(
      response,
      ResponseMessages.WORKFLOWORCHESTRATOR.CREATESUCCESS,
    );
  }
}