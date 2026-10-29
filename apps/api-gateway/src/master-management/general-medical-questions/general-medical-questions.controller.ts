import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { ResponseFactory } from '@app/shared';
import { GeneralMedicalQuestionsGatewayService } from './general-medical-questions.service';
import {
  CreateGeneralMedicalQuestionDto,
  UpdateGeneralMedicalQuestionDto,
  ListGeneralMedicalQuestionsQueryDto,
} from './dto/general-medical-question.dto';

@ApiTags('General Medical Questions')
@Controller('reference/general/medical-questions')
export class GeneralMedicalQuestionsController {
  constructor(private readonly service: GeneralMedicalQuestionsGatewayService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new medical question (parent illness, follow-up, or habit)' })
  @ApiResponse({ status: 201, description: 'Question created successfully' })
  async create(@Body() dto: CreateGeneralMedicalQuestionDto) {
    const result = await this.service.create(dto);
    return ResponseFactory.created(result, 'Question created successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List medical questions with optional filters (rootOnly, parentId, searchTerm)' })
  @ApiResponse({ status: 200, description: 'Questions retrieved successfully' })
  async list(@Query() query: ListGeneralMedicalQuestionsQueryDto) {
    const result = await this.service.list(query);
    return ResponseFactory.success(result, 'Questions retrieved successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a medical question by ID (includes child follow-up questions)' })
  @ApiParam({ name: 'id', description: 'Question UUID', example: 'b1010000-0000-0000-0000-000000000003' })
  @ApiResponse({ status: 200, description: 'Question retrieved successfully' })
  async getById(@Param('id') id: string) {
    const result = await this.service.getById(id);
    return ResponseFactory.success(result, 'Question retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a medical question by ID' })
  @ApiParam({ name: 'id', description: 'Question UUID' })
  @ApiResponse({ status: 200, description: 'Question updated successfully' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateGeneralMedicalQuestionDto,
  ) {
    const result = await this.service.update(id, dto);
    return ResponseFactory.success(result, 'Question updated successfully');
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete a medical question by ID' })
  @ApiParam({ name: 'id', description: 'Question UUID' })
  @ApiResponse({ status: 200, description: 'Question deleted successfully' })
  async delete(@Param('id') id: string) {
    const result = await this.service.delete(id);
    return ResponseFactory.success(result, 'Question deleted successfully');
  }
}
