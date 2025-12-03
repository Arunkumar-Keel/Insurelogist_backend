import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { transformFnDictionary } from './interface/transform-fn-dictionary.interface';
import { BaseResponse, ResponseFactory } from '@app/shared';

@Controller('transform-fn-dictionary')
export class TransformFnDictionaryController {
  constructor(private readonly transformFnDictionaryService: TransformFnDictionaryService) {}

  @Get("api-engine/transform-dictionary/:id")
   @ApiOperation({ summary: "Get a Schema Dependency by ID" })
   @ApiResponse({
     status: 200,
     description: ResponseMessages.SCHEMA_DEPENDENCY.CREATE_SUCCESS,
     type: BaseResponse<transformFnDictionary>,
   })
   async getTransformFnDictionary(
     @Param("id") id: string
   ): Promise<BaseResponse<transformFnDictionary>> {
     const category = await this.transformFnDictionaryService.getTransformFnDictionary(id);
     return ResponseFactory.success(category, ResponseMessages.SCHEMA_DEPENDENCY.FETCH_SUCCESS);
   }
 
}
