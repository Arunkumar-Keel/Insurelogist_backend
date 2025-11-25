import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
  WorkflowStepFilterDto,
} from '../dtos/workFlow-steps.dto';
import { WorkflowStepService } from './workFlow-steps.service';

@ApiTags('Workflow Steps')
@Controller('reference/api-engine')
export class WorkflowStepController {
  constructor(
    private readonly workflowStepService: WorkflowStepService,
  ) {}

  @Post('work-flow-steps')
  @ApiOperation({ summary: 'Create a new workflow step' })
  @ApiResponse({
    status: 201,
    description: 'Workflow step created successfully',
    type: BaseResponse<CreateWorkflowStepDto>,
  })
  async createWorkFlowStep(
    @Body() dto: CreateWorkflowStepDto,
  ): Promise<BaseResponse<any>> {
    try {
      console.log('Controller received DTO:', dto);
      
      const data = await this.workflowStepService.createWorkflowStep(dto);
      console.log('Getting response from workflow step gRPC service:', data);
      
      if (!data) {
        console.error('Received undefined data from service');
        return ResponseFactory.error('Failed to create workflow step - no data returned');
      }
      
      const response = ResponseFactory.created(
        data,
        'Workflow step created successfully',
      );
      return response;
    } catch (error) {
      console.error('Controller error:', error);
      throw error;
    }
  }

  @Get('work-flow-steps/:id')
  @ApiOperation({ summary: 'Get workflow step by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step retrieved successfully',
    type: BaseResponse<CreateWorkflowStepDto>,
  })
  async getWorkFlowStep(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowStepService.getWorkflowStep(id);
    
    if (!data) {
      return ResponseFactory.notFound('Workflow step not found');
    }
    
    const response = ResponseFactory.success(
      data,
      'Workflow step retrieved successfully',
    );
    return response;
  }

  @Put('work-flow-steps/:id')
  @ApiOperation({ summary: 'Update workflow step by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step updated successfully',
    type: BaseResponse<UpdateWorkflowStepDto>,
  })
  async updateWorkFlowStep(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowStepDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowStepService.updateWorkflowStep({
      ...dto,
      id,
    });
    
    if (!data) {
      return ResponseFactory.notFound('Workflow step not found');
    }
    
    const response = ResponseFactory.success(
      data,
      'Workflow step updated successfully',
    );
    return response;
  }

  @Get('work-flow-steps')
  @ApiOperation({ summary: 'List workflow steps with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  async listWorkFlowSteps(
    @Query() query: WorkflowStepFilterDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const result = await this.workflowStepService.listWorkflowSteps({
      page,
      limit,
      ...filters,
    });

    const responseData = {
      workflow_steps: result.workflow_steps,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow steps retrieved successfully',
    );
    return response;
  }

  @Post('work-flow-steps/delete')
  @ApiOperation({ summary: 'Delete workflow steps by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkFlowSteps(
    @Body() dto: DeleteWorkflowStepDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepService.deleteWorkflowSteps(dto);
    const response = ResponseFactory.success(
      result,
      'Workflow steps deleted successfully',
    );
    return response;
  }

  @Get('work-flow-steps/dictionary/:workflowDictionaryId')
  @ApiOperation({ summary: 'Get all steps for a workflow dictionary' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepsByDictionary(
    @Param('workflowDictionaryId') workflowDictionaryId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepService.listWorkflowSteps({
      workflowDictionaryId,
      page,
      limit,
    });

    const responseData = {
      workflow_steps: result.workflow_steps,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow steps retrieved successfully',
    );
    return response;
  }

  @Get('work-flow-steps/type/:stepType')
  @ApiOperation({ summary: 'Get all steps by type' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepsByType(
    @Param('stepType') stepType: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepService.listWorkflowSteps({
      stepType: stepType as any,
      page,
      limit,
    });

    const responseData = {
      workflow_steps: result.workflow_steps,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow steps retrieved successfully',
    );
    return response;
  }
}