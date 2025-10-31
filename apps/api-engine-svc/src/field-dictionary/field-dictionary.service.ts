import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { FieldDictionaryDto, UpdateFieldDictionaryDto } from './dto/field-dictionary.dto';
import { FieldDictionary } from './interface/field-dictionary.interface';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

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
  const field = await this.prisma.fieldDictionary.findFirst({
    where: {
      id,
      isDeleted: false,
    },
    include: {
      dataType: true,
      widgetType: true,
      fieldCategory: true,
    },
  });

  if (!field) {
    return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.NOT_FOUND);
  }
 const product = field.gProductId
      ? await this.grpcValidator.verify(
          'masters',
          'GetGeneralKeyValueStore',
          { id: field.gProductId },
          'general product',
          { returnData: true },
        )
      : null;
  const result = {
    ...field,
    dataType: field.dataType,
    product: product,
    widgetType: field.widgetType,
    fieldCategory: field.fieldCategory,
  };

  return result;
}

async updateFieldDictionary(id: string, dto: UpdateFieldDictionaryDto) {
  const existing = await this.repo.findFirst<any>('fieldDictionary', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.FIELD_DICTIONARY.NOT_FOUND);
  }

  let product = null;
  if (dto.gProductId) {
    const productData = await this.grpcValidator.verify(
      'masters',
      'GetGeneralKeyValueStore',
      { id: dto.gProductId },
      'general product',
      { returnData: true },
    );
    product = productData || null;
  }

  let parsedConstraints = {};
  try {
    parsedConstraints =
      typeof dto.constraints === 'string'
        ? JSON.parse(dto.constraints)
        : dto.constraints ?? existing.constraints ?? {};
  } catch {
    return ResponseFactory.badRequest(ResponseMessages.FIELD_DICTIONARY.VALIDATION_FAILED);
  }

  let parsedWidgetOptions = {};
  try {
    parsedWidgetOptions =
      typeof dto.widgetOptions === 'string'
        ? JSON.parse(dto.widgetOptions)
        : dto.widgetOptions ?? existing.widgetOptions ?? {};
  } catch {
    return ResponseFactory.badRequest(ResponseMessages.FIELD_DICTIONARY.VALIDATION_FAILED);
  }

  const updated = await this.repo.update('fieldDictionary', { id }, {
    name: dto.name ?? existing.name,
    label: dto.label ?? existing.label,
    dataTypeId: dto.dataTypeId ?? existing.dataTypeId,
    constraints: parsedConstraints,
    widgetTypeId: dto.widgetTypeId ?? existing.widgetTypeId,
    widgetOptions: parsedWidgetOptions,
    fieldCategoryId: dto.fieldCategoryId ?? existing.fieldCategoryId,
    isRequired: dto.isRequired ?? existing.isRequired,
    gProductId: dto.gProductId ?? existing.gProductId,
    description: dto.description ?? existing.description,
    isActive: dto.isActive ?? existing.isActive,
  });

  const field = await this.prisma.fieldDictionary.findFirst({
    where: { id: updated.id },
    include: {
      dataType: true,
      widgetType: true,
      fieldCategory: true,
    },
  });

  const result = {
    ...field,
    product,
  };

  return result
}

async deleteFieldDictionary(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existing = await this.repo.findAll<any>('fieldDictionary', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(field => field.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Field Dictionary entries with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
    );
  }

  await Promise.all(
    foundIds.map(id =>
      this.repo.update('fieldDictionary', { id }, { isDeleted: true, updatedAt: new Date() }),
    ),
  );

  return ResponseFactory.success(
    { deletedIds: foundIds },
    ResponseMessages.FIELD_DICTIONARY.DELETE_SUCCESS || 'Field Dictionary deleted successfully.',
  );
}

async listFieldDictionary(pagination: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page = 1,
    limit = 10,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = pagination;

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'fielddictionary',
    filters,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  where.isDeleted = false;

  const query: any = { where, orderBy };

  if (select && Object.keys(select).length > 0) query.select = select;
  else {
    query.include = {
      dataType: true,
      widgetType: true,
      fieldCategory: true,
    };
  }

  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  const [items, total] = await Promise.all([
    this.repo.findAll<any>('fieldDictionary', query),
    this.repo.count<any>('fieldDictionary', where),
  ]);

  if (dropdown) {
    return {
      items: items.map((i) => ({
        id: i.id,
        label: i.label,
        name: i.name,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  const itemsWithProduct = await Promise.all(
    items.map(async (item) => {
      let product: { id: string; keyName: string } | null = null;

      if (item.gProductId) {
        const productData = await this.grpcValidator.verify(
          'masters',
          'GetGeneralKeyValueStore',
          { id: item.gProductId },
          'general product',
          { returnData: true },
        );

        if (productData && typeof productData === 'object') {
          product = {
            id: (productData as any).id ?? '',
            keyName: (productData as any).keyName ?? '',
          };
        }
      }

      return { ...item, product };
    })
  );

  return {
    items: itemsWithProduct,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}




}

