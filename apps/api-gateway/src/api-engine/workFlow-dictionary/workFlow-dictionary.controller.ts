import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowDictionaryDto,
  DeleteWorkFlowDictionary,
  UpdateWorkflowDictionaryDto,
  WorkflowDictionaryFilterDto,
} from '../dtos/workFlow-dictionary.dto';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';

@ApiTags('WorkFlow Dictionary')
@Controller('reference/api-engine')
export class WorkflowDictionaryController {
  constructor(
    private readonly workflowDictionaryService: WorkflowDictionaryService,
  ) {}

  @Post('work-flow-dictionary')
  @ApiOperation({ summary: 'Create a new workflow dictionary record' })
  @ApiResponse({
    status: 201,
    description: 'Workflow dictionary created successfully',
    type: BaseResponse<CreateWorkflowDictionaryDto>,
  })
  async createWorkFlowDictionary(
    @Body() dto: CreateWorkflowDictionaryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.createWorkflowDictionary(dto);
    console.log('Getting response from workflow dictionary gRPC service', data);
    const response = ResponseFactory.created(
      data,
      'Workflow dictionary created successfully',
    );
    return response;
  }

  @Get('work-flow-dictionary/:id')
  @ApiOperation({ summary: 'Get workflow dictionary by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionary retrieved successfully',
    type: BaseResponse<CreateWorkflowDictionaryDto>,
  })
  async getWorkFlowDictionary(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.getWorkflowDictionary(id);
    const response = ResponseFactory.success(
      data,
      'Workflow dictionary retrieved successfully',
    );
    console.log('Final response:', JSON.stringify(response, null, 2));
    return response;
  }

  @Put('work-flow-dictionary/:id')
  @ApiOperation({ summary: 'Update workflow dictionary by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionary updated successfully',
    type: BaseResponse<UpdateWorkflowDictionaryDto>,
  })
  async updateWorkFlowDictionary(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowDictionaryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.updateWorkflowDictionary({
      ...dto,
      id,
    });
    const response = ResponseFactory.success(
      data,
      'Workflow dictionary updated successfully',
    );
    return response;
  }

  @Get('work-flow-dictionary')
  @ApiOperation({ summary: 'List workflow dictionaries with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionaries retrieved successfully',
    type: BaseResponse,
  })
  async listWorkFlowDictionary(
    @Query() query: WorkflowDictionaryFilterDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const result = await this.workflowDictionaryService.listWorkflowDictionaries({
      page,
      limit,
      ...filters,
    });

    const responseData = {
      workflow_dictionaries: result.workflow_dictionaries,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow dictionaries retrieved successfully',
    );
    return response;
  }

  @Post('work-flow-dictionary/delete')
  @ApiOperation({ summary: 'Delete workflow dictionaries by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionaries deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkFlowDictionary(
    @Body() dto: DeleteWorkFlowDictionary,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowDictionaryService.deleteWorkflowDictionaries(
      dto,
    );
    const response = ResponseFactory.success(
      result,
      'Workflow dictionaries deleted successfully',
    );
    return response;
  }
}