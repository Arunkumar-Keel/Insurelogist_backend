import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { FieldDictionaryDto } from './dto/field-dictionary.dto';
import { FieldDictionary } from './interface/field-dictionary.interface';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class FieldDictionaryService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
        private readonly grpcValidator: DynamicGrpcValidationService,
    
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFieldDictionary(dto: FieldDictionaryDto) {
  const dataType = await this.repo.findFirst('apiEngineKeyValueStore', {
    id: dto.dataTypeId,
    isDeleted: false,
  });
  if (!dataType) {
    return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.DATA_TYPE_NOT_FOUND);
  }
  if (dto.widgetTypeId) {
    const widgetType = await this.repo.findFirst('apiEngineKeyValueStore', {
      id: dto.widgetTypeId,
      isDeleted: false,
    });
    if (!widgetType) {
      return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.WIDGET_TYPE_NOT_FOUND);
    }
  }
  const fieldCategory = await this.repo.findFirst('apiEngineKeyValueStore', {
    id: dto.fieldCategoryId,
    isDeleted: false,
  });
  if (!fieldCategory) {
    return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.CATEGORY_NOT_FOUND);
  }

  if (!dto.gProductId) {
      return ResponseFactory.badRequest('Missing required field: gProductId');
    }

    const product = await this.grpcValidator.verify(
      'masters',                       
      'getGeneralKeyValueStore',        
      { id: dto.gProductId },           
      'general product',                
      { returnData: true },             
    );

    if (!product) {
      return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.PRODUCT_NOT_FOUND);
    }

  const existingField = await this.repo.findFirst('fieldDictionary', {
    gProductId: dto.gProductId,
    name: dto.name,
    fieldCategoryId: dto.fieldCategoryId,
    isDeleted: false,
  });
  if (existingField) {
    return ResponseFactory.conflict(ResponseMessages.FIELD_DICTIONARY.ALREADY_EXISTS);
  }

  let parsedConstraints = {};
  let parsedWidgetOptions = {};

  try {
    parsedConstraints =
      typeof dto.constraints === 'string'
        ? JSON.parse(dto.constraints)
        : dto.constraints ?? {};
  } catch {
    return ResponseFactory.badRequest(ResponseMessages.FIELD_DICTIONARY.VALIDATION_FAILED);
  }

  try {
    parsedWidgetOptions =
      typeof dto.widgetOptions === 'string'
        ? JSON.parse(dto.widgetOptions)
        : dto.widgetOptions ?? {};
  } catch {
    return ResponseFactory.badRequest(ResponseMessages.FIELD_DICTIONARY.VALIDATION_FAILED);
  }

  const newStore = await this.repo.create<FieldDictionaryDto, Partial<FieldDictionaryDto>>(
    'fieldDictionary',
    {
      name: dto.name,
      label: dto.label,
      dataTypeId: dto.dataTypeId,
      constraints: parsedConstraints,
      widgetTypeId: dto.widgetTypeId,
      widgetOptions: parsedWidgetOptions,
      fieldCategoryId: dto.fieldCategoryId,
      isRequired: dto.isRequired,
      gProductId: dto.gProductId,
      description: dto.description,
      isActive: dto.isActive ?? true,
    },
  );

  return newStore
}

 async getFieldDictionary(id: string) {
    const field = await this.repo.findFirst('fieldDictionary', {
      id,
      isDeleted: false,
    });

    if (!field) {
      return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.NOT_FOUND);
    }
    return field

  }

}