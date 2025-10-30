import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FieldDictionaryService } from './field-dictionary.service';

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
    const category = await this.fieldDictionaryService.getFieldDictionary(id);
    return category;
  }
}