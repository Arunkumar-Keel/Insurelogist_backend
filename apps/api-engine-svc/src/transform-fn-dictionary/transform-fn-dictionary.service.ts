import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class TransformFnDictionaryService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,

  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getTransformFnDictionary(id: string) {
    try {
      const record = await this.repo.findFirst<any>('transformFnDictionary', {
        id,
        isDeleted: false,
      });
      return record;

    } catch (error) {
      throw error;


    }
  }


   async listTransformFnDictionary(pagination: {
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
        entityName: 'transformfndictionary',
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
  
      const query: any = {
        where,
        orderBy,
      };
  
      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {
      
      }
  
      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }
  
      const [items, total] = await Promise.all([
        this.repo.findAll<any>('transformFnDictionary', query),
        this.repo.count<any>('transformFnDictionary', where),
      ]);
  
      return {
        items,
        total,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    }
}
