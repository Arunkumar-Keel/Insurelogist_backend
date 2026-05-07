import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { MediaService } from './media.service';
import { ResponseFactory, BaseResponse } from '@app/shared';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Common – Media & Uploads')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
@Controller('common/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Global File Upload',
    description: 'Upload any file by specifying an entity type (e.g., lead-document, posp-kyc).',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'entityType'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        entityType: {
          type: 'string',
          description: 'Type: lead_policy_doc, lead_quote_doc, lead_payment_proof, posp_kyc_doc, general',
          example: 'lead_policy_doc',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'File uploaded successfully', type: BaseResponse })
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('entityType') entityType: string,
  ): Promise<BaseResponse<any>> {
    if (!file) {
      return ResponseFactory.error('No file uploaded', [], HttpStatus.BAD_REQUEST);
    }
    if (!entityType) {
      return ResponseFactory.error('entityType is required', [], HttpStatus.BAD_REQUEST);
    }

    const result = await this.mediaService.uploadFile(file, entityType);
    return ResponseFactory.success(result, 'File uploaded successfully');
  }
}
