import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dto/body-type.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { MotorBodyType } from './interface/body-type.interface';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions, SEARCHABLE_FIELDS } from '@app/shared/utils/query-utils';

@Injectable()
export class BodyTypeService {
    private readonly repo: RepositoryService;
   constructor(private readonly prisma: PrismaService) {
      this.repo = new RepositoryService(prisma);
    }
   async createBodyType(dto: CreateBodyTypeDto) {
      const existing = await this.repo.findFirst(
        'motorBodyType',
        { name: dto.name, isDeleted: false }
      );

      if (existing) {
        return ResponseFactory.conflict(
          ResponseMessages.BODY_TYPE.ALREADY_EXISTS
        );
      }
      const newBodyType = await this.repo.create(
        'motorBodyType',
        {
          name: dto.name,
          isActive: dto.isActive ?? true,
        }
      );
      return newBodyType;

    } 
   


 async getBodyType(id: string) {
  const bodyType = await this.repo.findFirst<MotorBodyType>('motorBodyType', {
    id,
    isDeleted: false,
  });

  if (!bodyType) {
    ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
  }
return bodyType
}

 async updateBodyType(id: string, dto: UpdateBodyTypeDto) {
  const existing = await this.repo.findFirst<MotorBodyType>(
    'motorBodyType',
    { id, isDeleted: false }
  );

  if (!existing) {
    ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
  }

  if (dto.name && dto.name !== existing.name) {
    const duplicate = await this.repo.findFirst<MotorBodyType>(
      'motorBodyType',
      { name: dto.name, isDeleted: false }
    );

    if (duplicate) {
      ResponseFactory.conflict(ResponseMessages.BODY_TYPE.ALREADY_EXISTS);
    }
  }

  const updated = await this.repo.update<MotorBodyType, Partial<MotorBodyType>>(
    'motorBodyType',
    { id },
    {
      name: dto.name ?? existing.name,
      isActive: dto.isActive ?? existing.isActive,
    }
  );

 return updated
}

async listBodyType(payload: {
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
  } = payload;

  const enforcedFilters = { ...filters, isDeleted: false };

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'motorbodytype',
    filters: enforcedFilters,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  let items: MotorBodyType[] = [];
  let total = 0;

  if (dropdown && select) {
    items = await this.repo.findAll<MotorBodyType>('motorBodyType', {
      where,
      select,
      orderBy,
    });
    total = items.length;
  } else {
    items = await this.repo.findAll<MotorBodyType>('motorBodyType', {
      where,
      orderBy,
      take,
      skip,
    });
    total = await this.repo.count<MotorBodyType>('motorBodyType', where);
  }

  return {
    items,
    total,
    currentPage: dropdown ? 0 : page,
    totalPages: dropdown ? 0 : Math.ceil(total / limit),
    limit,
  };
}








 async deleteBodyType(ids: string[] | string) {
 const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existing = await this.repo.findAll<MotorBodyType>('motorBodyType', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map((bt) => bt.id);
  const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    ResponseFactory.notFound(
      `Body Type(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
    );
  }

  await Promise.all(
    foundIds.map((id) =>
      this.repo.update<MotorBodyType, Partial<MotorBodyType>>(
        'motorBodyType',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );

  return ResponseFactory.success(
    { deletedCount: foundIds.length },
    ResponseMessages.BODY_TYPE.DELETE_SUCCESS
  );
}



}
