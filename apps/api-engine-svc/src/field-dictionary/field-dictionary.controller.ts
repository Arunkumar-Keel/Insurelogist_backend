import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FieldDictionaryService } from './field-dictionary.service';
import { UpdateFieldDictionaryDto,ListFieldDictionaryDto } from './dto/field-dictionary.dto';

@Controller('api-engine-field-dictionary')
export class FieldDictionaryController {
  constructor(private readonly fieldDictionaryService: FieldDictionaryService) { }

  @GrpcMethod('ApiEngineService', 'CreateFieldDictionary')
 async createFieldDictionary(data: any) {
  let parsedConstraints: Record<string, any> = {};
  if (typeof data.constraints === 'string') {
    try {
      parsedConstraints = JSON.parse(data.constraints);
    } catch {
      parsedConstraints = {};
    }
  } else {
    parsedConstraints = data.constraints ?? {};
  }

  let parsedWidgetOptions: Record<string, any> = {};
  if (typeof data.widgetOptions === 'string') {
    try {
      parsedWidgetOptions = JSON.parse(data.widgetOptions);
    } catch {
      parsedWidgetOptions = {};
    }
  } else {
    parsedWidgetOptions = data.widgetOptions ?? {};
  }

  const newField = await this.fieldDictionaryService.createFieldDictionary({
    ...data,
    constraints: parsedConstraints,
    widgetOptions: parsedWidgetOptions,
  });

  return {
    ...newField,
    constraints: JSON.stringify(newField.constraints ?? {}),
    widgetOptions: JSON.stringify(newField.widgetOptions ?? {}),
  };
}

  @GrpcMethod('ApiEngineService', 'GetFieldDictionary')
 async getFieldDictionary({ id }: { id: string }) {
  const dictionary = await this.fieldDictionaryService.getFieldDictionary(id)as any;
  return {
    ...dictionary,
    constraints: JSON.stringify(dictionary.constraints || {}),
    widgetOptions: JSON.stringify(dictionary.widgetOptions || {}),
  };
}
@GrpcMethod('ApiEngineService', 'UpdateFieldDictionary')
async updateFieldDictionary(data: { id: string } & UpdateFieldDictionaryDto) {
  const { id, ...dto } = data;
  const field = await this.fieldDictionaryService.updateFieldDictionary(id, dto);
 return {
    ...field,
    constraints: JSON.stringify(field.constraints || {}),
    widgetOptions: JSON.stringify(field.widgetOptions || {}),
  };
}

 @GrpcMethod('ApiEngineService', 'DeleteFieldDictionary')
  async deleteFieldDictionary(data: { ids: string[] }) {
    await this.fieldDictionaryService.deleteFieldDictionary(data.ids); return {};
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
    isActive,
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