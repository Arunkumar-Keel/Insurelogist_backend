import { Controller, Get, Post, Body, Param, Delete, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateFormBlueprintDto,
  UpdateFormBlueprintDto,
  DeleteFormBluePrintDto,
  formbluePrintListDto,
} from '../dtos/form-blue-print.dto';
import { FormBlueprintService } from './form-blue-print.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Form Blueprint')
@Controller('reference/api-engine')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FormBlueprintController {
  constructor(private readonly formBlueprintService: FormBlueprintService) {}

  @Post('form-blueprint')
  @ApiOperation({ summary: 'Create a new Form Blueprint record' })
  @ApiResponse({
    status: 201,
    description: 'Form Blueprint created successfully',
    type: BaseResponse<CreateFormBlueprintDto>,
  })
  async createFormBlueprint(
    @Body() dto: CreateFormBlueprintDto,
  ): Promise<BaseResponse<any>> {
 if (!dto.jsonSchema || typeof dto.jsonSchema !== 'object') {
      return ResponseFactory.badRequest('jsonSchema must be a valid object');
    } const payload :any = {
      ...dto,
      effectiveFrom: dto.effectiveFrom instanceof Date 
        ? dto.effectiveFrom.toISOString() 
        : dto.effectiveFrom,
      effectiveTo: dto.effectiveTo instanceof Date 
        ? dto.effectiveTo.toISOString() 
        : dto.effectiveTo,
    };
    const data = await this.formBlueprintService.createFormBlueprint(payload);
    const response = ResponseFactory.created(data, 'Form Blueprint created successfully');
    
    return response;
  }

  @Get('form-blueprint/:id')
  @ApiOperation({ summary: 'Get Form Blueprint by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form Blueprint retrieved successfully',
    type: BaseResponse<CreateFormBlueprintDto>,
  })
  async getFormBlueprint(@Param('id') id: string): Promise<BaseResponse<any>> {

    const data = await this.formBlueprintService.getFormBlueprint(id);
    const response = ResponseFactory.success(data, 'Form Blueprint retrieved successfully');
    return response;
  }

  @Put('form-blueprint/:id')
  @ApiOperation({ summary: 'Update Form Blueprint by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form Blueprint updated successfully',
    type: BaseResponse<UpdateFormBlueprintDto>,
  })
  async updateFormBlueprint(
    @Param('id') id: string,
    @Body() dto: UpdateFormBlueprintDto,
  ): Promise<BaseResponse<any>> {
 if (dto.jsonSchema !== undefined && 
        (typeof dto.jsonSchema !== 'object' || dto.jsonSchema === null)) {
      return ResponseFactory.badRequest('jsonSchema must be a valid object');
    }

    const payload: any = { ...dto, id };
    if (dto.effectiveFrom instanceof Date) {
      payload.effectiveFrom = dto.effectiveFrom.toISOString();
    }
    if (dto.effectiveTo instanceof Date) {
      payload.effectiveTo = dto.effectiveTo.toISOString();
    }
    const data = await this.formBlueprintService.updateFormBlueprint(payload);
    return ResponseFactory.success(data, 'Form Blueprint updated successfully');
  }

  @Get('form-blueprint')
  @ApiOperation({ summary: 'List Form Blueprints with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form Blueprints retrieved successfully',
    type: BaseResponse,
  })
  async listFormBlueprints(@Query() query: formbluePrintListDto): Promise<BaseResponse<any>> {

    const { page = 1, limit = 10, ...filters } = query;
    const result = await this.formBlueprintService.listFormBlueprints({ page, limit, ...filters });

    const responseData = {
      form_blueprints: result.form_blueprints,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Form Blueprints retrieved successfully',
    );
    return response;
  }

  @Post('form-blueprint/delete')
  @ApiOperation({ summary: 'Delete Form Blueprints by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form Blueprints deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteFormBlueprints(
    @Body() dto: DeleteFormBluePrintDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.formBlueprintService.deleteFormBlueprints(dto);
    const response = ResponseFactory.success(result, 'Form Blueprints deleted successfully');
    return response;
  }
}
