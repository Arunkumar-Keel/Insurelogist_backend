import { Controller, Get, Post, Body, Param, Delete, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { 
  CreateFormSectionDto, 
  UpdateFormSectionDto, 
  ListFormSectionDto,
  FormSectionResponseDto, 
  DeleteFormSectionDto
} from '../dtos/form-section.dto';
import { FormSectionService } from './form-section-service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Form Section')
@Controller('masters')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FormSectionController {
  constructor(private readonly formSectionService: FormSectionService) {}

  @Post('form-section')
  @ApiOperation({ summary: 'Create a new Form Section' })
  @ApiResponse({
    status: 201,
    description: 'Form section created successfully',
    type: BaseResponse<FormSectionResponseDto>,
  })
  async createFormSection(
    @Body() dto: CreateFormSectionDto,
  ): Promise<BaseResponse<any>> {
    
    const data = await this.formSectionService.createFormSection(dto);
    const response = ResponseFactory.created(data, 'Form section created successfully');    
    return response;
  }

  @Get('form-section/:id')
  @ApiOperation({ summary: 'Get form section by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form section retrieved successfully',
    type: BaseResponse<FormSectionResponseDto>,
  })
  async getFormSection(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {    
    const data = await this.formSectionService.getFormSection(id);
    
    const response = ResponseFactory.success(data, 'Form section retrieved successfully');    
    return response;
  }

  @Put('form-section/:id')
  @ApiOperation({ summary: 'Update form section by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form section updated successfully',
    type: BaseResponse<FormSectionResponseDto>,
  })
  async updateFormSection(
    @Param('id') id: string,
    @Body() dto: UpdateFormSectionDto,
  ): Promise<BaseResponse<any>> {
    
    const data = await this.formSectionService.updateFormSection({
      ...dto,
      id,
    });
    
    const response = ResponseFactory.success(data, 'Form section updated successfully');    
    return response;
  }

  @Get('form-section')
  @ApiOperation({ summary: 'List form sections with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form sections retrieved successfully',
    type: BaseResponse,
  })
  async listFormSections(
    @Query() query: ListFormSectionDto,
  ): Promise<BaseResponse<any>> {
    
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.formSectionService.listFormSections({
      page,
      limit,
      ...filters,
    });
    
    const responseData = { 
      form_sections: result.form_sections, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
      
    const response = ResponseFactory.success(
      responseData,
      'Form sections retrieved successfully',
    );
    
    return response;
  }

  @Post('form-section/delete')
  @ApiOperation({ summary: 'Delete form section by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form sections deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteFormSections(
    @Body() dto: DeleteFormSectionDto,
  ): Promise<BaseResponse<any>> {    
    const result = await this.formSectionService.deleteFormSections(dto);
    
    const response = ResponseFactory.success(result, 'Form sections deleted successfully');    
    return response;
  }
}