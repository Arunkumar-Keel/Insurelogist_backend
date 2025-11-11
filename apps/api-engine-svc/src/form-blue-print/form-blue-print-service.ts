import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateFormBlueprintDto, UpdateFormBlueprintDto } from '../dtos/form-blue-print';
import { FormBlueprintInterface } from '../interface/FormBlueprint.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class FormBlueprintService {
  private readonly logger = new Logger(FormBlueprintService.name);
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
        private readonly grpcValidator: DynamicGrpcValidationService,
    
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFormBlueprint(dto: CreateFormBlueprintDto) {
  const isGProductIdExists =  await this.grpcValidator.verify(
        'masters',
        'GetGeneralKeyValueCategory',
        { id: dto.gProductId },
        'general product',
        { returnData: true },
      );      

      const isCategoryIdExists = await this.prisma.apiEngineKeyValueStore.findFirst({
        where: {
         id : dto.apiCategoryId,
          isDeleted: false,
        },
      });
      
if (!isCategoryIdExists) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `API Category with ID ${dto.apiCategoryId} not found`,
    });
  }

    try {
      const formBlueprint = await this.repo.create<FormBlueprintInterface, Partial<FormBlueprintInterface>>(
        'formBlueprint',
        {
          gProductId: dto.gProductId,
          apiCategoryId: dto.apiCategoryId,
          version: dto.version,
          jsonSchema: dto.jsonSchema,
          effectiveFrom: dto.effectiveFrom,
          effectiveTo: dto.effectiveTo,
          isActive: dto.isActive ?? true,
        }
      );

      return {
        ...formBlueprint,
        gProductName : isGProductIdExists?.categoryName
      };
    } catch (error) {
      this.logger.error('Error creating form blueprint', error);
      throw error;
    }
  }

  async getFormBlueprint(id: string) {
    const formBlueprint = await this.repo.findFirst<FormBlueprintInterface>(
      'formBlueprint',
      { id, isDeleted: false }
    );

    if (!formBlueprint) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Form Blueprint not found',
      });
    }

    return formBlueprint;
  }

  async updateFormBlueprint(dto: { id: string } & UpdateFormBlueprintDto) {
    const existingBlueprint = await this.repo.findFirst<FormBlueprintInterface>(
      'formBlueprint',
      {
        id: dto.id,
        isDeleted: false,
      }
    );

    if (!existingBlueprint) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Form Blueprint not found',
      });
    }

    const updatedBlueprint = await this.repo.update<FormBlueprintInterface, UpdateFormBlueprintDto>(
      'formBlueprint',
      { id: dto.id },
      {
        gProductId: dto.gProductId ?? existingBlueprint.gProductId,
        apiCategoryId: dto.apiCategoryId ?? existingBlueprint.apiCategoryId,
        version: dto.version ?? existingBlueprint.version,
        jsonSchema: dto.jsonSchema ?? existingBlueprint.jsonSchema,
        effectiveFrom: dto.effectiveFrom ?? existingBlueprint.effectiveFrom,
        effectiveTo: dto.effectiveTo ?? existingBlueprint.effectiveTo,
        isActive: dto.isActive ?? existingBlueprint.isActive,
        updatedAt: new Date().toISOString(),
      }
    );

    this.logger.log(`Form Blueprint updated: ${dto.id}`);
    return updatedBlueprint;
  }

  async listFormBlueprints(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
    isActive?: boolean;
    gProductId?: string;
    apiCategoryId?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      isActive,
      gProductId,
      apiCategoryId,
    } = payload;

    const where: Record<string, any> = { isDeleted: false };
    
    if (isActive !== undefined) where.isActive = isActive;
    if (gProductId) where.gProductId = gProductId;
    if (apiCategoryId) where.apiCategoryId = apiCategoryId;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    const queryOptions = buildQueryOptions({
      entityName: 'formBlueprint',
      filters: where,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const { dropdown: _unused, ...repoQuery } = queryOptions;

    const [items, totalItems] = await this.repo.runInTransaction(async () => [
      await this.repo.findAll<FormBlueprintInterface>('formBlueprint', {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: repoQuery.select,
      }),
      await this.repo.count<FormBlueprintInterface>('formBlueprint', repoQuery.where),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page, limit };
  }

  async deleteFormBlueprints(
    ids: string[] | string,
    deletedBy?: string
  ): Promise<{ message: string; deletedIds: string[] }> {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existingBlueprints = await this.repo.findAll<FormBlueprintInterface>('formBlueprint', {
      where: {
        id: { in: idArray },
        isDeleted: false,
      },
    });

    if (!existingBlueprints.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `No active form blueprints found for the given IDs.`,
      });
    }

    const foundIds = existingBlueprints.map(b => b.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Form Blueprints with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      });
    }

    for (const blueprint of existingBlueprints) {
      try {
        await this.repo.update<FormBlueprintInterface, Partial<FormBlueprintInterface>>(
          'formBlueprint',
          { id: blueprint.id },
          {
            isDeleted: true,
            isActive: false,
            deletedBy: deletedBy || 'system',
            deletedAt: new Date().toISOString(),
          }
        );

        this.logger.log(`Successfully deleted form blueprint: ${blueprint.id}`);
      } catch (error) {
        this.logger.error(
          `Error deleting form blueprint ${blueprint.id}: ${error.message}`,
          error.stack
        );
      }
    }

    return {
      message: `Successfully deleted ${foundIds.length} form blueprint(s).`,
      deletedIds: foundIds,
    };
  }
}