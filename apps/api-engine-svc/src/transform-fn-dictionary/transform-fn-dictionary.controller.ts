import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListTransformFnDictionaryDto } from './dto/transform-fn-dictionary.dto';

@Controller('transform-fn-dictionary')
export class TransformFnDictionaryController {
  constructor(private readonly transformFnDictionaryService: TransformFnDictionaryService) { }

  @GrpcMethod('ApiEngineService', 'GetTransformFnDictionary')
  async getTransformFnDictionary(payload: { id: string;meta?:any }) {
    const { id,meta} = payload;
    const mapping = await this.transformFnDictionaryService.getTransformFnDictionary(id,meta);
    let result = {
      ...mapping,
      sampleInput:  mapping.sampleOutput?JSON.stringify(mapping.sampleInput):null,
      sampleOutput: mapping.sampleOutput?JSON.stringify(mapping.sampleOutput):null,
      configSchema: mapping.configSchema
        ? JSON.stringify(mapping.configSchema)
        : null,
    }
    return result
  };

  @GrpcMethod('ApiEngineService', 'ListTransformFnDictionary')
  async listTransformFnDictionary(payload: ListTransformFnDictionaryDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page,
      limit,
      isActive,
      category,
      code,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;
    const filters = { isActive, createdBy, updatedBy, code, category };

    const result = await this.transformFnDictionaryService.listTransformFnDictionary({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });


    const items = result.items.map((transform) => ({
      ...transform,
        sampleInput:  transform.sampleOutput?JSON.stringify(transform.sampleInput):null,
      sampleOutput: transform.sampleOutput?JSON.stringify(transform.sampleOutput):null,
      configSchema: transform.configSchema
        ? JSON.stringify(transform.configSchema)
        : null,
    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }

}
