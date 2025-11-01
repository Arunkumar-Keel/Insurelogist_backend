import { Controller } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';

@Controller('fieldmapping')
export class FieldmappingController {
  constructor(private readonly fieldmappingService: FieldmappingService) { }

  @GrpcMethod('ApiEngineService', 'CreateFieldMapping')
  async createFieldMapping(data: any) {
    let parsedmappingConfig: Record<string, any> = {};
    if (typeof data.mappingConfig === 'string') {
      try {
        parsedmappingConfig = JSON.parse(data.mappingConfig);
      } catch {
        parsedmappingConfig = {};
      }
    } else {
      parsedmappingConfig = data.mappingConfig ?? {};
    }


    const newField = await this.fieldmappingService.createFieldMapping({
      ...data,
      mappingConfig: parsedmappingConfig,
    });

    return {
      ...newField,
      mappingConfig: JSON.stringify(newField.mappingConfig ?? {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'GetFieldMapping')
  async getFieldMapping({ id }: { id: string }) {
    const mapping = await this.fieldmappingService.getFieldMapping(id) as any;
    return {
      ...mapping,
      mappingConfig: JSON.stringify(mapping.mappingConfig || {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateFieldMapping')
  async updateFieldMapping(data: { id: string } & UpdateFieldMappingDto) {
    const { id, ...dto } = data;
    const field = await this.fieldmappingService.updateFieldMapping(id, dto);
   return {
      ...field,
      mappingConfig: JSON.stringify(field.mappingConfig || {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFieldMapping')
  async deleteFieldMapping(data: { ids: string[] }) {
    await this.fieldmappingService.deleteFieldMapping(data.ids); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListFieldMapping')
  async listFieldMapping(payload: ListFieldMappingDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      fieldId,
      iRegistryId,
      apiCategoryId,
      transformFnId,
      deleted,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;
  
    const filters = {
      isActive,
      fieldId,
      iRegistryId,
      transformFnId,
      apiCategoryId,
      deleted,
      createdBy,
      updatedBy,
    };
  
    const result = await this.fieldmappingService.listFieldMapping({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });
  
    return {
      items: result.items,
      total: result.total,
      currentPage: result.page, 
      totalPages: result.totalPages,
    };
  }
  
}
