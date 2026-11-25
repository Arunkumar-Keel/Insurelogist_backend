import { Controller } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';

@Controller('fieldmapping')
export class FieldmappingController {
  constructor(private readonly fieldmappingService: FieldmappingService) { }

  @GrpcMethod('ApiEngineService', 'CreateFieldMapping')
  async createFieldMapping(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      mappingConfig: data.mappingConfig ? JSON.parse(data.mappingConfig) : {},


    };

    const newField = await this.fieldmappingService.createFieldMapping(parsedData);

    return {
      ...newField,
      mappingConfig: JSON.stringify(newField.mappingConfig ?? {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'GetFieldMapping')
  async getFieldMapping(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const mapping = await this.fieldmappingService.getFieldMapping(id, meta) as any;
    return {
      ...mapping,
      mappingConfig: JSON.stringify(mapping.mappingConfig || {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'GetFieldMap')
  async getFieldMap(payload: { iRegistryId: string, apiCategoryId: string, dataDirectionId: string, gSubProductId?: string, iPlanVariantId?: string }) {
    try {
      const { iRegistryId, apiCategoryId, dataDirectionId, gSubProductId, iPlanVariantId } = payload;
      // Pass gSubProductId and iPlanVariantId to the service
      const mappings = await this.fieldmappingService.getFieldMap(
        iRegistryId,
        apiCategoryId,
        dataDirectionId,
        gSubProductId,
        iPlanVariantId
      ) as any[];

      if (!mappings || mappings.length === 0) return { items: [] };

      const formatted = mappings.map((item) => ({
        ...item,
        mappingConfig: typeof item.mappingConfig === 'string'
          ? item.mappingConfig
          : JSON.stringify(item.mappingConfig || {}),
        arrayMetadata: typeof item.arrayMetadata === 'string'
          ? item.arrayMetadata
          : JSON.stringify(item.arrayMetadata || {}),

      }));

      return { items: formatted };
    } catch (error) {
      throw error;
    }
  }


  @GrpcMethod('ApiEngineService', 'UpdateFieldMapping')
  async updateFieldMapping(data: { id: string, meta?: any } & UpdateFieldMappingDto) {
    let { id, meta, ...dto } = data;

    const parsedDto = {
      ...dto,
      mappingConfig: typeof dto.mappingConfig === 'string' ? JSON.parse(dto.mappingConfig) : dto.mappingConfig,

    };
    const field = await this.fieldmappingService.updateFieldMapping(id, parsedDto, meta);
    return {
      ...field,
      mappingConfig: JSON.stringify(field.mappingConfig),
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFieldMapping')
  async deleteFieldMapping(data: { ids: string[], meta?: any }) {
    await this.fieldmappingService.deleteFieldMapping(data.ids, data.meta); return {};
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
      dataDirectionId,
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
      dataDirectionId,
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
    const items = result.items.map((item) => ({
      ...item,
      mappingConfig: JSON.stringify(item.mappingConfig),
    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }

}
