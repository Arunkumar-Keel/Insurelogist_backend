import { Controller, Get, Post, Body, Param} from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { FieldDictionaryDto } from './dto/field-dictionary.dto';
import { FieldDictionary } from './interface/field-dictionary.interface';

@Controller('reference')
export class FieldDictionaryController {
  constructor(private readonly fieldDictionaryService: FieldDictionaryService) {}
  @Post("api-engine/field-dictionary")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<FieldDictionary>,
  })
 async createFieldDictionary(
  @Body() dto: FieldDictionaryDto
): Promise<BaseResponse<FieldDictionary>> {
  console.log(dto,"dtooo")
  const field = await this.fieldDictionaryService.createFieldDictionary(dto);
   const parsedResponse = {
      ...field,
      constraints:
        typeof field.constraints === "string" ? JSON.parse(field.constraints) : field.constraints,
      widgetOptions:
        typeof field.widgetOptions === "string"
          ? JSON.parse(field.widgetOptions)
          : field.widgetOptions,
    };
  return ResponseFactory.created(parsedResponse, ResponseMessages.KEY_VALUE.CREATE_SUCCESS);
}


@Get("api-engine/field-dictionary/:id")
  @ApiOperation({ summary: "Get a Api Engine Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<FieldDictionary>,
  })
  async getApiEngineKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<FieldDictionary>> {
    const keyValue = await this.fieldDictionaryService.getFieldDictionary(id);
     const parsedResponse = {
    ...keyValue,
    constraints: typeof keyValue.constraints === 'string'
      ? JSON.parse(keyValue.constraints)
      : keyValue.constraints,
       widgetOptions: typeof keyValue.widgetOptions === 'string'
      ? JSON.parse(keyValue.widgetOptions)
      : keyValue.widgetOptions,
  };
    return ResponseFactory.success(parsedResponse, ResponseMessages.KEY_VALUE.FETCH_SUCCESS);
  }
 
}
