import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FieldDictionaryService } from './field-dictionary.service';
import { UpdateFieldDictionaryDto, ListFieldDictionaryDto } from './dto/field-dictionary.dto';
import { sanitizeGrpcPayload } from '@app/shared/utils/grpc-payload-sanitizer';

@Controller('api-engine-field-dictionary')
export class FieldDictionaryController {
  constructor(private readonly fieldDictionaryService: FieldDictionaryService) { }

  @GrpcMethod('ApiEngineService', 'CreateFieldDictionary')
  async createFieldDictionary(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      parsedConstraints: data.parsedConstraints ? JSON.parse(data.parsedConstraints) : {},
      parsedWidgetOptions: data.parsedWidgetOptions ? JSON.parse(data.parsedWidgetOptions) : {},


    };


    const newField = await this.fieldDictionaryService.createFieldDictionary(parsedData);

    return {
      ...newField,
      constraints: JSON.stringify(newField.constraints),
      widgetOptions: JSON.stringify(newField.widgetOptions),
    };
  }

  @GrpcMethod('ApiEngineService', 'GetFieldDictionary')
  async getFieldDictionary(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;

    const dictionary = await this.fieldDictionaryService.getFieldDictionary(id, meta) as any;
    return {
      ...dictionary,
      constraints: JSON.stringify(dictionary.constraints || {}),
      widgetOptions: JSON.stringify(dictionary.widgetOptions || {}),
    };
  }
  @GrpcMethod('ApiEngineService', 'UpdateFieldDictionary')
  async updateFieldDictionary(data: { id: string, meta?: any } & UpdateFieldDictionaryDto) {
    const { id, meta, ...dto } = data;
    const parsedDto = {
      ...dto,
      constraints: typeof dto.constraints === 'string' ? JSON.parse(dto.constraints) : dto.constraints,
      widgetOptions: typeof dto.widgetOptions === 'string' ? JSON.parse(dto.widgetOptions) : dto.widgetOptions,

    };
    const field = await this.fieldDictionaryService.updateFieldDictionary(id, parsedDto, meta);
    return {
      ...field,
      constraints: JSON.stringify(field.constraints || {}),
      widgetOptions: JSON.stringify(field.widgetOptions || {}),
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFieldDictionary')
  async deleteFieldDictionary(data: { ids: string[], meta?: any }) {
    await this.fieldDictionaryService.deleteFieldDictionary(data.ids, data.meta); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListFieldDictionary')
  async listFieldDictionary(payload: ListFieldDictionaryDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive ,
      dataTypeId,
      gProductId,
      widgetTypeId,
      fieldCategoryId,
      deleted,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;

  payload = sanitizeGrpcPayload(payload);

  const filters = {
      isActive,
      widgetTypeId,
      fieldCategoryId,
      dataTypeId,
      gProductId,
      deleted,
      createdBy,
      updatedBy,
    };

    const result = await this.fieldDictionaryService.listFieldDictionary({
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
      constraints: JSON.stringify(item.constraints ?? {}),
      widgetOptions: JSON.stringify(item.widgetOptions ?? {}),
    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }

}