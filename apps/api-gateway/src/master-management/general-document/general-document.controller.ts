import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  Req,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  CreateGeneralDocumentGatewayDto,
  UpdateGeneralDocumentGatewayDto,
  ListGeneralDocumentsGatewayDto,
} from '../dtos/general-document.dto';
import { GeneralDocumentGatewayService } from './general-document.service';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('General Document Master')
@Controller('reference')
export class GeneralDocumentController {
  constructor(private readonly documentService: GeneralDocumentGatewayService) {}

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post('general/document')
  @ApiOperation({ summary: 'Create a new General Document master with optional file upload' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({
    status: 201,
    description: 'Document created successfully',
  })
  async createDocument(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateGeneralDocumentGatewayDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.documentService.createDocument(dto, file, meta);
    return ResponseFactory.created(result, 'Document created successfully');
  }

  @Get('general/document/:id')
  @ApiOperation({ summary: 'Get a General Document by ID' })
  @ApiResponse({
    status: 200,
    description: 'Document retrieved successfully',
  })
  async getDocument(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.documentService.getDocument(id, meta);
    return ResponseFactory.success(result, 'Document retrieved successfully');
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put('general/document/:id')
  @ApiOperation({ summary: 'Update a General Document by ID' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({
    status: 200,
    description: 'Document updated successfully',
  })
  async updateDocument(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateGeneralDocumentGatewayDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.documentService.updateDocument(id, dto, file, meta);
    return ResponseFactory.success(result, 'Document updated successfully');
  }

  @Get('general/document')
  @ApiOperation({ summary: 'List all General Documents with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Documents retrieved successfully',
  })
  async listDocuments(
    @Query() query: ListGeneralDocumentsGatewayDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.documentService.listDocuments(query);
    return ResponseFactory.success(result, 'Documents retrieved successfully');
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post('general/document-delete')
  @ApiOperation({ summary: 'Delete General Documents by IDs' })
  @ApiResponse({
    status: 200,
    description: 'Documents deleted successfully',
  })
  async deleteDocuments(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.documentService.deleteDocuments(dto, meta);
    return ResponseFactory.success(null, 'Documents deleted successfully');
  }
}
