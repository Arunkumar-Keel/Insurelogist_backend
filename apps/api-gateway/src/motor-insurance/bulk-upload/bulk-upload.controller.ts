import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { InsurerBulkUploadService } from './bulk-upload.service';


@ApiTags("Insurer Key Value Category")
@Controller("reference")
export class InsurerBulkUploadController {

  constructor(private readonly insurerBulkUploadService: InsurerBulkUploadService) { }

@Post('/motor/insurer/bulkUpload/:entity')
  @ApiOperation({ summary: "bulk data upload" })
  @ApiTags('Bulk Upload Motor Insurer')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('entity') entity: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.insurerBulkUploadService.bulkUpload(entity, file);
  }
}


