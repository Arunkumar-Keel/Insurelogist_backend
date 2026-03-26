import { Controller, Get, Post, Body, Param, Delete, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateFormBindingDto, DeleteFormBindingDto, ListFormBindingDto, UpdateFormBindingDto } from '../dtos/form-binding.dto';
import { FormBindingService } from './form-binding.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Form Binding')
@Controller('masters')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FormBindingController {
  constructor(private readonly formBindingService: FormBindingService) {}

  @Post('form-binding')
  @ApiOperation({ summary: 'Create a new Form binding' })
  @ApiResponse({
    status: 201,
    description: 'Form binding created successfully',
    type: BaseResponse<any>,
  })
  async createFormBinding(
    @Body() dto: CreateFormBindingDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.formBindingService.createFormBinding(dto);
    const response = ResponseFactory.created(data, 'Form binding created successfully');    
    return response;
  }

  @Get('form-binding/:id')
  @ApiOperation({ summary: 'Get form binding by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form binding retrieved successfully',
    type: BaseResponse<any>,
  })
  async getFormBinding(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {    
    const data = await this.formBindingService.getFormBinding(id);
    
    const response = ResponseFactory.success(data, 'Form binding retrieved successfully');    
    return response;
  }

  @Put('form-binding/:id')
  @ApiOperation({ summary: 'Update form binding by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form binding updated successfully',
    type: BaseResponse<any>,
  })
  async updateFormBinding(
    @Param('id') id: string,
    @Body() dto: UpdateFormBindingDto,
  ): Promise<BaseResponse<any>> {
    
    const data = await this.formBindingService.updateFormBinding({
      ...dto,
      id,
    });
    
    const response = ResponseFactory.success(data, 'Form binding updated successfully');    
    return response;
  }

  @Get('form-binding')
  @ApiOperation({ summary: 'List form bindings with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form bindings retrieved successfully',
    type: BaseResponse,
  })
  async listFormBindings(
    @Query() query: ListFormBindingDto,
  ): Promise<BaseResponse<any>> {
    
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.formBindingService.listformBindings({
      page,
      limit,
      ...filters,
    });
    
    const responseData = { 
      form_bindings: result.form_bindings, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
      
    const response = ResponseFactory.success(
      responseData,
      'Form bindings retrieved successfully',
    );
    
    return response;
  }

  @Post('form-binding/delete')
  @ApiOperation({ summary: 'Delete form binding by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form bindings deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteFormBindings(
    @Body() dto: DeleteFormBindingDto,
  ): Promise<BaseResponse<any>> {    
    const result = await this.formBindingService.deleteformBindings(dto);
    
    const response = ResponseFactory.success(result, 'Form bindings deleted successfully');    
    return response;
  }
}