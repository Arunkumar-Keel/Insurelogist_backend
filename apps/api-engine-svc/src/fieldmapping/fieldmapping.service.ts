import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { CreateFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class FieldmappingService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,

  ) {
    this.repo = new RepositoryService(prisma);
  }


  async createFieldMapping(dto: CreateFieldMappingDto) {    
    const [fieldExists, registryExists, apiCategoryExists, transformFnExists] =
      await Promise.all([
        this.repo.findFirst('fieldDictionary', {
          id: dto.fieldId,
          isDeleted: false,
        }),
        this.repo.findFirst('insurerRegistry', {
          id: dto.iRegistryId,
          isDeleted: false,
        }),
        this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.apiCategoryId,
        }),
        dto.transformFnId
          ? this.repo.findFirst('transformFnDictionary', {
            id: dto.transformFnId,
          })
          : Promise.resolve(true),
      ]);

    if (!fieldExists) {
      return ResponseFactory.notFound(
        ResponseMessages.FIELD_MAPPING.FIELD_NOT_FOUND,
      );
    }

    if (!registryExists) {
      return ResponseFactory.notFound(
        ResponseMessages.FIELD_MAPPING.REGISTRY_NOT_FOUND,
      );
    }

    if (!apiCategoryExists) {
      return ResponseFactory.notFound(
        ResponseMessages.FIELD_MAPPING.API_CATEGORY_NOT_FOUND,
      );
    }

    if (dto.transformFnId && !transformFnExists) {
      return ResponseFactory.notFound(
        ResponseMessages.FIELD_MAPPING.TRANSFORM_FN_NOT_FOUND,
      );
    }
    const existing = await this.prisma.fieldMapping.findFirst({
      where: {
        fieldId: dto.fieldId,
        iRegistryId: dto.iRegistryId,
        apiCategoryId: dto.apiCategoryId,
        version: dto.version,
        dataDirection: dto.dataDirection,
        isDeleted: false,
      },
    });

    if (existing) {
      return ResponseFactory.conflict(
        ResponseMessages.FIELD_MAPPING.DUPLICATE_ENTRY,
      );
    }
    const newStore = await this.repo.create<CreateFieldMappingDto, Partial<CreateFieldMappingDto>>(
      'fieldMapping',
      {
        fieldId: dto.fieldId,
        iRegistryId: dto.iRegistryId,
        apiCategoryId: dto.apiCategoryId,
        externalFieldPath: dto.externalFieldPath,
        dataDirection: dto.dataDirection,
        transformFnId: dto.transformFnId,
        mappingConfig: dto.mappingConfig,
        version: dto.version,
        isActive: dto.isActive ?? true,
      },
    );

    return newStore
  }


  async getFieldMapping(id: string) {
    const field = await this.repo.findFirst<any>('fieldMapping', {
      id,
      isDeleted: false,
    });

    if (!field) {
      return ResponseFactory.notFound(ResponseMessages.FIELD_MAPPING.NOT_FOUND);
    }

    const [
      fieldDictionary,
      insurerRegistry,
      apiCategory,
      transformFns,
    ] = await Promise.all([
      field.fieldId
        ? this.repo.findFirst<any>('fieldDictionary', { id: field.fieldId })
        : null,
      field.iRegistryId
        ? this.repo.findFirst<any>('insurerRegistry', { id: field.iRegistryId })
        : null,
      field.apiCategoryId
        ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: field.apiCategoryId })
        : null,
      field.transformFnId
        ? this.repo.findFirst<any>('transformFnDictionary', { id: field.transformFnId })
        : null,
    ]);

    const result = {
      ...field,
      fieldDictionary,
      insurerRegistry,
      apiCategory,
      transformFns,
    };
    return result

  }

  
 async updateFieldMapping(id: string, dto: UpdateFieldMappingDto) {
  const existing = await this.repo.findFirst<any>('fieldMapping', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(
      ResponseMessages.FIELD_MAPPING.NOT_FOUND,
    );
  }

  const [fieldExists, registryExists, apiCategoryExists, transformFnExists] =
    await Promise.all([
      dto.fieldId
        ? this.repo.findFirst('fieldDictionary', {
            id: dto.fieldId,
            isDeleted: false,
          })
        : Promise.resolve(true),
      dto.iRegistryId
        ? this.repo.findFirst('insurerRegistry', {
            id: dto.iRegistryId,
            isDeleted: false,
          })
        : Promise.resolve(true),
      dto.apiCategoryId
        ? this.repo.findFirst('apiEngineKeyValueStore', {
            id: dto.apiCategoryId,
          })
        : Promise.resolve(true),
      dto.transformFnId
        ? this.repo.findFirst('transformFnDictionary', {
            id: dto.transformFnId,
          })
        : Promise.resolve(true),
    ]);

  if (dto.fieldId && !fieldExists) {
    return ResponseFactory.notFound(
      ResponseMessages.FIELD_MAPPING.FIELD_NOT_FOUND,
    );
  }

  if (dto.iRegistryId && !registryExists) {
    return ResponseFactory.notFound(
      ResponseMessages.FIELD_MAPPING.REGISTRY_NOT_FOUND,
    );
  }

  if (dto.apiCategoryId && !apiCategoryExists) {
    return ResponseFactory.notFound(
      ResponseMessages.FIELD_MAPPING.API_CATEGORY_NOT_FOUND,
    );
  }

  if (dto.transformFnId && !transformFnExists) {
    return ResponseFactory.notFound(
      ResponseMessages.FIELD_MAPPING.TRANSFORM_FN_NOT_FOUND,
    );
  }

  const updated = await this.repo.update<any, Partial<UpdateFieldMappingDto>>(
    'fieldMapping',
    { id },
    {
      fieldId: dto.fieldId ?? existing.fieldId,
      iRegistryId: dto.iRegistryId ?? existing.iRegistryId,
      apiCategoryId: dto.apiCategoryId ?? existing.apiCategoryId,
      externalFieldPath: dto.externalFieldPath ?? existing.externalFieldPath,
      dataDirection: dto.dataDirection ?? existing.dataDirection,
      transformFnId: dto.transformFnId ?? existing.transformFnId,
      mappingConfig: dto.mappingConfig ?? existing.mappingConfig,
      version: dto.version ?? existing.version,
      isActive: dto.isActive ?? existing.isActive,

    },
  );

  const [
    fieldDictionary,
    insurerRegistry,
    apiCategory,
    transformFns,
  ] = await Promise.all([
    updated.fieldId
      ? this.repo.findFirst<any>('fieldDictionary', { id: updated.fieldId })
      : null,
    updated.iRegistryId
      ? this.repo.findFirst<any>('insurerRegistry', { id: updated.iRegistryId })
      : null,
    updated.apiCategoryId
      ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: updated.apiCategoryId })
      : null,
    updated.transformFnId
      ? this.repo.findFirst<any>('transformFnDictionary', { id: updated.transformFnId })
      : null,
  ]);

  const result = {
    ...updated,
    fieldDictionary,
    insurerRegistry,
    apiCategory,
    transformFns,
  };

  return result
}

async deleteFieldMapping(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existing = await this.repo.findAll<any>('fieldMapping', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(field => field.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Field Mapping entries with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
    );
  }

  await Promise.all(
    foundIds.map(id =>
      this.repo.update('fieldMapping', { id }, { isDeleted: true, updatedAt: new Date() }),
    ),
  );

 
}

async listFieldMapping(pagination: {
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
    entityName: 'fieldmapping',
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

  if (dropdown) {
    query.select = {
      id: true,
      fieldId: true,
      iRegistryId: true,
      apiCategoryId: true,
      fieldDictionary: {
        select: { id: true, name: true, label: true },
      },
      insurerRegistry: {
        select: { id: true,  },
      },
      apiCategory: {
        select: { id: true, },
      },
    };
  } else if (select && Object.keys(select).length > 0) {
    query.select = select;
  } else {
    query.include = {
      fieldDictionary: true,
      insurerRegistry: true,
      apiCategory: true,
      transformFns: true,
    };
  }

  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  const [items, total] = await Promise.all([
    this.repo.findAll<any>('fieldMapping', query),
    this.repo.count<any>('fieldMapping', where),
  ]);

  if (dropdown) {
    return {
      items: items.map((i) => ({
        id: i.id,
        fieldId: i.fieldId,
        iRegistryId: i.iRegistryId,
        apiCategoryId: i.apiCategoryId,
        label:
          i.fieldDictionary?.label ||
          i.apiCategory?.name ||
          i.insurerRegistry?.name ||
          i.id,
        name:
          i.fieldDictionary?.name ||
          i.apiCategory?.name ||
          i.insurerRegistry?.name ||
          i.id,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  return {
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}


}
