import { Controller, Get, Post, Body, Param, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateFormUiSchemaDto, DeleteFormUiSchemaDto, ListFormUiSchemaDto, UpdateFormUiSchemaDto } from '../dtos/form-ui-schema.dto';
import { FormUiSchemaGatewayService } from './form-ui-schema.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Form UI Schema')
@Controller('api-engine')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FormUiSchemaGatewayController {
  constructor(private readonly formUiSchemaService: FormUiSchemaGatewayService) {}

  @Post('form-ui-schema')
  @ApiOperation({ summary: 'Create a new Form UI Schema' })
  @ApiResponse({
    status: 201,
    description: 'Form UI schema created successfully',
  })
  async createFormUiSchema(
    @Body() dto: CreateFormUiSchemaDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.formUiSchemaService.createFormUiSchema(dto);
    return ResponseFactory.created(data, 'Form UI schema created successfully');
  }

  @Get('form-ui-schema/:id')
  @ApiOperation({ summary: 'Get form UI schema by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form UI schema retrieved successfully',
  })
  async getFormUiSchema(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.formUiSchemaService.getFormUiSchema(id);
    return ResponseFactory.success(data, 'Form UI schema retrieved successfully');
  }

  @Put('form-ui-schema/:id')
  @ApiOperation({ summary: 'Update form UI schema by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form UI schema updated successfully',
  })
  async updateFormUiSchema(
    @Param('id') id: string,
    @Body() dto: UpdateFormUiSchemaDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.formUiSchemaService.updateFormUiSchema({
      ...dto,
      id,
    });
    return ResponseFactory.success(data, 'Form UI schema updated successfully');
  }

  @Get('form-ui-schema')
  @ApiOperation({ summary: 'List form UI schemas with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form UI schemas retrieved successfully',
  })
  async listFormUiSchemas(
    @Query() query: ListFormUiSchemaDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.formUiSchemaService.listFormUiSchemas({
      page,
      limit,
      ...filters,
    });
    
    const responseData = { 
      form_ui_schemas: result.form_ui_schemas, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
    
    return ResponseFactory.success(
      responseData,
      'Form UI schemas retrieved successfully',
    );
  }

  @Post('form-ui-schema/delete')
  @ApiOperation({ summary: 'Delete form UI schemas by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form UI schemas deleted successfully',
  })
  async deleteFormUiSchemas(
    @Body() dto:DeleteFormUiSchemaDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.formUiSchemaService.deleteFormUiSchemas(dto);
    return ResponseFactory.success(result, 'Form UI schemas deleted successfully');
  }
}