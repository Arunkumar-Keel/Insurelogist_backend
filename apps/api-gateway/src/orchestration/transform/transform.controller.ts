import { Controller, Post, Body } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

import { TransformService } from './transform.service';
import { TransformRequestDto,TransformResponseDto } from './dto/transform-request.dto';

import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Controller()
export class TransformController {
  constructor(private readonly transformService: TransformService) {}

  @Post('transform')
  @ApiOperation({ summary: 'Transform internal data to external format' })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.API_ENDPOINT.FETCH_SUCCESS,
    type: BaseResponse<TransformResponseDto>,
  })
  async transform(
    @Body() dto: TransformRequestDto,
  ): Promise<BaseResponse<TransformResponseDto>> {
    const response = await this.transformService.createTransform(dto);

    return ResponseFactory.created(
      response,
      ResponseMessages.API_ENDPOINT.FETCH_SUCCESS,
    );
  }
}
