import {
  Controller,
  Get,
  Post,
  Put,
  Query,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { WorkflowJourneyGatewayService } from './workflow-journey.service';
import {
  GetNextWorkflowQueryDto,
  ListWorkflowJourneyQueryDto,
  CreateWorkflowJourneyDto,
  UpdateWorkflowJourneyDto,
  DeleteWorkflowJourneyDto,
} from './dto/workflow-journey.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';

@ApiTags('Workflow Journey')
@Controller('orchestration')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class WorkflowJourneyGatewayController {
  constructor(private readonly service: WorkflowJourneyGatewayService) {}

  @Get('work-flow-journey/next')
  @ApiOperation({ summary: 'Query next workflow code in journey for product/insurer' })
  @ApiResponse({
    status: 200,
    description: 'Next workflow in journey retrieved successfully',
    type: BaseResponse,
  })
  async getNextWorkflow(
    @Query() query: GetNextWorkflowQueryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.service.getNextWorkflow(query);
    return ResponseFactory.success(
      data,
      'Next workflow in journey retrieved successfully',
    );
  }

  @Get('work-flow-journey/:id')
  @ApiOperation({ summary: 'Get workflow journey by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow journey retrieved successfully',
    type: BaseResponse<CreateWorkflowJourneyDto>,
  })
  async getWorkflowJourney(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.service.getJourneyById(id);
    return ResponseFactory.success(
      data,
      'Workflow journey retrieved successfully',
    );
  }

  @Post('work-flow-journey')
  @ApiOperation({ summary: 'Create a new workflow journey record' })
  @ApiResponse({
    status: 201,
    description: 'Workflow journey created successfully',
    type: BaseResponse<CreateWorkflowJourneyDto>,
  })
  async createWorkflowJourney(
    @Body() dto: CreateWorkflowJourneyDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const data = await this.service.createJourney(dto);
    return ResponseFactory.created(
      data,
      'Workflow journey created successfully',
    );
  }

  @Put('work-flow-journey/:id')
  @ApiOperation({ summary: 'Update workflow journey by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow journey updated successfully',
    type: BaseResponse<UpdateWorkflowJourneyDto>,
  })
  async updateWorkflowJourney(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowJourneyDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const data = await this.service.updateJourney(id, dto);
    return ResponseFactory.success(
      data,
      'Workflow journey updated successfully',
    );
  }

  @Get('work-flow-journey')
  @ApiOperation({ summary: 'List workflow journeys with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow journeys retrieved successfully',
    type: BaseResponse,
  })
  async listWorkflowJourney(
    @Query() query: ListWorkflowJourneyQueryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.service.listJourneys(query);
    return ResponseFactory.success(
      data,
      'Workflow journeys retrieved successfully',
    );
  }

  @Post('work-flow-journey/delete')
  @ApiOperation({ summary: 'Delete workflow journeys by IDs' })
  @ApiResponse({
    status: 200,
    description: 'Workflow journeys deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkflowJourney(
    @Body() dto: DeleteWorkflowJourneyDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.service.deleteJourney(dto.id);
    return ResponseFactory.success(
      result,
      'Workflow journeys deleted successfully',
    );
  }
}
