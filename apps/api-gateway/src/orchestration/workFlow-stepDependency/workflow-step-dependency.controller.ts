// workflow-step-dependency.controller.ts
import { Controller, Get, Post, Body, Param, Put, Query, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowStepDependencyDto,
  UpdateWorkflowStepDependencyDto,
  DeleteWorkflowStepDependencyDto,
  WorkflowStepDependencyFilterDto,
} from './dto/workflow-StepDependency.dto';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
@Controller('reference/orchestration')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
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
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    try {
          const meta = extractMeta(req);
      const data = await this.workflowStepDependencyService.createWorkflowStepDependency(dto,meta);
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
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);
    const data = await this.workflowStepDependencyService.getWorkflowStepDependency(id,meta);    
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
    @Req() req: ExpressRequest,
    @Body() dto: UpdateWorkflowStepDependencyDto,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);

    const data = await this.workflowStepDependencyService.updateWorkflowStepDependency({
      ...dto,
      id,
    },meta);
    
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
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

        const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;

    const response = ResponseFactory.success(
      { items, total, page: currentPage, limit: responseLimit, totalPages },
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
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.workflowStepDependencyService.deleteWorkflowStepDependencies(dto,meta);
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
      // stepId,
      page,
      limit,
    });

    const responseData = {
      workflow_step_dependencies: result.items,
      total_count: result.totalPages,
      page: result.currentPage,
      limit,
      page_size: result.currentPage,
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
      // dependsOnStepId,
      page,
      limit,
    });

    const responseData = {
      workflow_step_dependencies: result.items,
      total_count: result.totalPages,
      page: result.totalPages,
      limit,
      page_size: result.currentPage,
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
      page,
      limit,
    });

  const responseData = {
      workflow_step_dependencies: result.items,
      total_count: result.total,
      page: result.currentPage,
      limit,
      page_size: result.currentPage,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow step dependencies retrieved successfully',
    );
    return response;
  }
}