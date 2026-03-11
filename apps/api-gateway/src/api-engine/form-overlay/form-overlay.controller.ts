import { Controller, Get, Post, Body, Param, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateFormOverlayDto,
  UpdateFormOverlayDto,
  DeleteFormOverlayDto,
  FormOverlayListDto,
} from '../dtos/form-overlay.dto';
import { FormOverlayService } from './form-overlat.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Form Overlay')
@Controller('reference/api-engine')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FormOverlayController {
  constructor(private readonly formOverlayService: FormOverlayService) {}

  @Post('form-overlay')
  @ApiOperation({ summary: 'Create a new Form Overlay record' })
  @ApiResponse({
    status: 201,
    description: 'Form Overlay created successfully',
    type: BaseResponse<CreateFormOverlayDto>,
  })
  async createFormOverlay(
    @Body() dto: CreateFormOverlayDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.formOverlayService.createFormOverlay(dto);
    const response = ResponseFactory.created(data, 'Form Overlay created successfully');
    return response;
  }

  @Get('form-overlay/:id')
  @ApiOperation({ summary: 'Get Form Overlay by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form Overlay retrieved successfully',
    type: BaseResponse<CreateFormOverlayDto>,
  })
  async getFormOverlay(@Param('id') id: string): Promise<BaseResponse<any>> {
    const data = await this.formOverlayService.getFormOverlay(id);
    const response = ResponseFactory.success(data, 'Form Overlay retrieved successfully');
    return response;
  }

  @Put('form-overlay/:id')
  @ApiOperation({ summary: 'Update Form Overlay by ID' })
  @ApiResponse({
    status: 200,
    description: 'Form Overlay updated successfully',
    type: BaseResponse<UpdateFormOverlayDto>,
  })
  async updateFormOverlay(
    @Param('id') id: string,
    @Body() dto: UpdateFormOverlayDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.formOverlayService.updateFormOverlay({ ...dto, id });
    const response = ResponseFactory.success(data, 'Form Overlay updated successfully');
    return response;
  }

  @Get('form-overlay')
  @ApiOperation({ summary: 'List Form Overlays with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Form Overlays retrieved successfully',
    type: BaseResponse,
  })
  async listFormOverlays(@Query() query: FormOverlayListDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const result = await this.formOverlayService.listFormOverlays({ page, limit, ...filters });

    const responseData = {
      form_overlays: result.form_overlays,
      total_count: result.total_count,
      page: result.page,
      limit,
      page_size: result.page_size,
    };

    const response = ResponseFactory.success(
      responseData,
      'Form Overlays retrieved successfully',
    );
    return response;
  }

  @Post('form-overlay/delete')
  @ApiOperation({ summary: 'Delete Form Overlays by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Form Overlays deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteFormOverlays(
    @Body() dto: DeleteFormOverlayDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.formOverlayService.deleteFormOverlays(dto);
    const response = ResponseFactory.success(result, 'Form Overlays deleted successfully');
    return response;
  }
}