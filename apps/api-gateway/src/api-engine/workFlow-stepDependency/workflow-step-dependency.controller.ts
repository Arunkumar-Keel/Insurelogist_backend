// workflow-step-dependency.controller.ts
import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowStepDependencyDto,
  UpdateWorkflowStepDependencyDto,
  DeleteWorkflowStepDependencyDto,
  WorkflowStepDependencyFilterDto,
} from '../dtos/workflow-StepDependency.dto';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';

@ApiTags('Workflow Step Dependencies')
@Controller('reference/api-engine')
export class WorkflowStepDependencyController {
  constructor(
    private readonly workflowStepDependencyService: WorkflowStepDependencyService,
  ) {}

  @Post('work-flow-step-dependencies')
  @ApiOperation({ summary: 'Create a new workflow step dependency' })
  @ApiResponse({
    status: 201,
    description: 'Workflow step dependency created successfully',
    type: BaseResponse<CreateWorkflowStepDependencyDto>,
  })
  async createWorkFlowStepDependency(
    @Body() dto: CreateWorkflowStepDependencyDto,
  ): Promise<BaseResponse<any>> {
    try {
      console.log('Controller received DTO:', dto);
      
      const data = await this.workflowStepDependencyService.createWorkflowStepDependency(dto);
      console.log('Getting response from workflow step dependency gRPC service:', data);
      
      if (!data) {
        console.error('Received undefined data from service');
        return ResponseFactory.error('Failed to create workflow step dependency - no data returned');
      }
      
      const response = ResponseFactory.created(
        data,
        'Workflow step dependency created successfully',
      );
      return response;
    } catch (error) {
      console.error('Controller error:', error);
      throw error;
    }
  }

  @Get('work-flow-step-dependencies/:id')
  @ApiOperation({ summary: 'Get workflow step dependency by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependency retrieved successfully',
    type: BaseResponse<CreateWorkflowStepDependencyDto>,
  })
  async getWorkFlowStepDependency(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowStepDependencyService.getWorkflowStepDependency(id);
    
    if (!data) {
      return ResponseFactory.notFound('Workflow step dependency not found');
    }
    
    const response = ResponseFactory.success(
      data,
      'Workflow step dependency retrieved successfully',
    );
    return response;
  }

  @Put('work-flow-step-dependencies/:id')
  @ApiOperation({ summary: 'Update workflow step dependency by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependency updated successfully',
    type: BaseResponse<UpdateWorkflowStepDependencyDto>,
  })
  async updateWorkFlowStepDependency(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowStepDependencyDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowStepDependencyService.updateWorkflowStepDependency({
      ...dto,
      id,
    });
    
    if (!data) {
      return ResponseFactory.notFound('Workflow step dependency not found');
    }
    
    const response = ResponseFactory.success(
      data,
      'Workflow step dependency updated successfully',
    );
    return response;
  }

  @Get('work-flow-step-dependencies')
  @ApiOperation({ summary: 'List workflow step dependencies with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependencies retrieved successfully',
    type: BaseResponse,
  })
  async listWorkFlowStepDependencies(
    @Query() query: WorkflowStepDependencyFilterDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
      page,
      limit,
      ...filters,
    });

    const responseData = {
      workflow_step_dependencies: result.workflow_step_dependencies,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow step dependencies retrieved successfully',
    );
    return response;
  }

  @Post('work-flow-step-dependencies/delete')
  @ApiOperation({ summary: 'Delete workflow step dependencies by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependencies deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkFlowStepDependencies(
    @Body() dto: DeleteWorkflowStepDependencyDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepDependencyService.deleteWorkflowStepDependencies(dto);
    const response = ResponseFactory.success(
      result,
      'Workflow step dependencies deleted successfully',
    );
    return response;
  }

  @Get('work-flow-step-dependencies/step/:stepId')
  @ApiOperation({ summary: 'Get all dependencies for a specific workflow step' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependencies retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepDependenciesByStep(
    @Param('stepId') stepId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
      stepId,
      page,
      limit,
    });

    const responseData = {
      workflow_step_dependencies: result.workflow_step_dependencies,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow step dependencies retrieved successfully',
    );
    return response;
  }

  @Get('work-flow-step-dependencies/depends-on/:dependsOnStepId')
  @ApiOperation({ summary: 'Get all steps that depend on a specific workflow step' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependencies retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepDependenciesByDependsOn(
    @Param('dependsOnStepId') dependsOnStepId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
      dependsOnStepId,
      page,
      limit,
    });

    const responseData = {
      workflow_step_dependencies: result.workflow_step_dependencies,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow step dependencies retrieved successfully',
    );
    return response;
  }

  @Get('work-flow-step-dependencies/type/:dependencyType')
  @ApiOperation({ summary: 'Get all dependencies by type' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step dependencies retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepDependenciesByType(
    @Param('dependencyType') dependencyType: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
      dependencyType: dependencyType as any,
      page,
      limit,
    });

    const responseData = {
      workflow_step_dependencies: result.workflow_step_dependencies,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow step dependencies retrieved successfully',
    );
    return response;
  }
}