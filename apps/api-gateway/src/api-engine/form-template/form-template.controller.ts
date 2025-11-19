import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateFormTemplateDto, DeleteFormTemplateDto, ListFormTemplateDto, UpdateFormTemplateDto } from '../dtos/form-template.dto';
import { FormTemplateGatewayService } from './form-template.service';

@ApiTags('Form Template')
@Controller('api-engine')
export class FormTemplateGatewayController {
  constructor(private readonly formTemplateService: FormTemplateGatewayService) {}

  @Post('form-template')
  @ApiOperation({ summary: 'Create a new Form Template' })
  @ApiResponse({
    status: 201,
    description: 'Form template created successfully',
  })
  async createFormTemplate(
    @Body() dto: CreateFormTemplateDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - CREATE ===');
    console.log('Request DTO:', JSON.stringify(dto, null, 2));
    
    const data = await this.formTemplateService.createFormTemplate(dto);
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    
    const response = ResponseFactory.created(data, 'Form template created successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Get('form-template/:id')
  @ApiOperation({ summary: 'Get form template by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form template retrieved successfully',
  })
  async getFormTemplate(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - GET BY ID ===');
    console.log('Request ID:', id);
    
    const data = await this.formTemplateService.getFormTemplate(id);
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    
    const response = ResponseFactory.success(data, 'Form template retrieved successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Put('form-template/:id')
  @ApiOperation({ summary: 'Update form template by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form template updated successfully',
  })
  async updateFormTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateFormTemplateDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - UPDATE ===');
    console.log('Request ID:', id);
    console.log('Request DTO:', JSON.stringify(dto, null, 2));
    
    const data = await this.formTemplateService.updateFormTemplate({
      ...dto,
      id,
    });
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    
    const response = ResponseFactory.success(data, 'Form template updated successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Get('form-template')
  @ApiOperation({ summary: 'List form templates with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form templates retrieved successfully',
  })
  async listFormTemplates(
    @Query() query: ListFormTemplateDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - LIST ===');
    console.log('Query params:', JSON.stringify(query, null, 2));
    
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.formTemplateService.listFormTemplates({
      page,
      limit,
      ...filters,
    });
    
    const responseData = { 
      form_templates: result.form_templates, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
    
    console.log('Response data object:', JSON.stringify(responseData, null, 2));
    
    const response = ResponseFactory.success(
      responseData,
      'Form templates retrieved successfully',
    );
    
    return response;
  }

  @Post('form-template/delete')
  @ApiOperation({ summary: 'Delete form template by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form templates deleted successfully',
  })
  async deleteFormTemplates(
    @Body() dto: DeleteFormTemplateDto,
  ): Promise<BaseResponse<any>> {
    
    const result = await this.formTemplateService.deleteFormTemplates(dto);
    const response = ResponseFactory.success(result, 'Form templates deleted successfully');    
    return response;
  }
}