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
import { InsurerMedicalQuestionsGatewayService } from './insurer-medical-questions.service';
import {
  CreateInsurerMedicalQuestionDto,
  UpdateInsurerMedicalQuestionDto,
  ListInsurerMedicalQuestionsQueryDto,
} from './dto/insurer-medical-question.dto';

@ApiTags('Insurer Medical Questions')
@Controller('reference/insurer/medical-questions')
export class InsurerMedicalQuestionsController {
  constructor(private readonly service: InsurerMedicalQuestionsGatewayService) {}

  @Post()
  @ApiOperation({ summary: 'Map a general medical question to an insurer code and optionally attach to product' })
  @ApiResponse({ status: 201, description: 'Insurer medical question mapped successfully' })
  async create(@Body() dto: CreateInsurerMedicalQuestionDto) {
    const result = await this.service.create(dto);
    return ResponseFactory.created(result, 'Insurer medical question mapped successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List insurer medical questions with filters (gInsurerId, gProductId, gSubProductId)' })
  @ApiResponse({ status: 200, description: 'Insurer medical questions retrieved successfully' })
  async list(@Query() query: ListInsurerMedicalQuestionsQueryDto) {
    const result = await this.service.list(query);
    return ResponseFactory.success(result, 'Insurer medical questions retrieved successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get insurer medical question by ID (includes product mappings)' })
  @ApiParam({ name: 'id', description: 'Insurer Question UUID' })
  @ApiResponse({ status: 200, description: 'Insurer medical question retrieved successfully' })
  async getById(@Param('id') id: string) {
    const result = await this.service.getById(id);
    return ResponseFactory.success(result, 'Insurer medical question retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update an insurer medical question by ID' })
  @ApiParam({ name: 'id', description: 'Insurer Question UUID' })
  @ApiResponse({ status: 200, description: 'Insurer medical question updated successfully' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerMedicalQuestionDto,
  ) {
    const result = await this.service.update(id, dto);
    return ResponseFactory.success(result, 'Insurer medical question updated successfully');
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete an insurer medical question by ID' })
  @ApiParam({ name: 'id', description: 'Insurer Question UUID' })
  @ApiResponse({ status: 200, description: 'Insurer medical question deleted successfully' })
  async delete(@Param('id') id: string) {
    const result = await this.service.delete(id);
    return ResponseFactory.success(result, 'Insurer medical question deleted successfully');
  }
}
