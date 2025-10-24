import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { RpcException } from '@nestjs/microservices';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';
import { ResponseFactory } from '@app/shared';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { MotorBodyStyle } from './interface/body-style.interface';
import { MotorBodyType } from '../body-type/interface/body-type.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class BodyStyleService {
       private readonly repo: RepositoryService;
      constructor(private readonly prisma: PrismaService) {
         this.repo = new RepositoryService(prisma);
       }

 async createBodyStyle(dto: CreateBodyStyleDto) {
  const existing = await this.repo.findFirst('motorBodyStyle', {
    name: dto.name,
    motorBodyTypeId: dto.motorBodyTypeId,
    isDeleted: false,
  });

  if (existing) {
    return ResponseFactory.conflict('BodyStyle with this name already exists for the given MotorBodyType.');
  }

  const bodyType = await this.repo.findFirst('motorBodyType', {
    id: dto.motorBodyTypeId,
    isDeleted: false,
  });

  if (!bodyType) {
    return ResponseFactory.notFound('Related MotorBodyType not found.');
  }

  const newBodyStyle = await this.repo.create('motorBodyStyle', {
    name: dto.name,
    motorBodyTypeId: dto.motorBodyTypeId,
    isActive: dto.isActive ?? true,
  });

  return newBodyStyle;
}


 async getBodyStyle(id: string) {
  if (!id) {
    return ResponseFactory.badRequest('BodyStyle ID is required.');
  }

  const bodyStyle = await this.repo.findFirst<MotorBodyStyle>('motorBodyStyle', {
    id,
    isActive: true,
    isDeleted: false,
  });

  if (!bodyStyle) {
    return ResponseFactory.notFound('Active BodyStyle not found or has been deleted.');
  }

  const bodyType = await this.repo.findFirst<MotorBodyType>('motorBodyType', {
    id: bodyStyle.motorBodyTypeId,
    isDeleted: false,
  });

  return {
    ...bodyStyle,
    bodyType: bodyType ? { id: bodyType.id, name: bodyType.name } : null,
  };
}

async updateBodyStyle(dto: { id: string } & UpdateBodyStyleDto) {
  const { id, ...updateData } = dto;
  const existing = await this.repo.findFirst<MotorBodyStyle>('motorBodyStyle', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound('BodyStyle not found');
  }

  if (updateData.name && updateData.name !== existing.name) {
    const duplicate = await this.repo.findFirst<MotorBodyStyle>('motorBodyStyle', {
      name: updateData.name,
      isDeleted: false,
    });

    if (duplicate) {
      return ResponseFactory.conflict('BodyStyle with this name already exists');
    }
  }

  if (updateData.motorBodyTypeId && updateData.motorBodyTypeId !== existing.motorBodyTypeId) {
    const bodyType = await this.repo.findFirst<MotorBodyType>('motorBodyType', {
      id: updateData.motorBodyTypeId,
      isDeleted: false,
    });

    if (!bodyType) {
      return ResponseFactory.notFound('Related MotorBodyType not found');
    }
  }

  const updated = await this.repo.update<MotorBodyStyle, Partial<MotorBodyStyle>>(
    'motorBodyStyle',
    { id },
    {
      ...updateData,
      motorBodyTypeId: updateData.motorBodyTypeId ?? existing.motorBodyTypeId,
      name: updateData.name ?? existing.name,
      isActive: updateData.isActive ?? existing.isActive,
    }
  );

  return updated;
}



 async listBodyStyle(payload: {
  page?: number;
  limit?: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  isDeleted?: boolean;
  bodyTypeId?: string;
  dropdown?: boolean;
  createdBy?: string;
  updatedBy?: string;
}) {
  const {
    page = 1,
    limit = 10,
    searchTerm,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    isActive,
    isDeleted = false,
    bodyTypeId,
    dropdown = false,
    createdBy,
    updatedBy,
  } = payload;

  const filters: Record<string, any> = { isDeleted };
  if (isActive !== undefined) filters.isActive = isActive;
  if (bodyTypeId) filters.motorBodyTypeId = bodyTypeId;
  if (createdBy) filters.createdBy = createdBy;
  if (updatedBy) filters.updatedBy = updatedBy;

  const queryOptions = buildQueryOptions({
    entityName: 'motorbodystyle',
    filters,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  const { dropdown: _unused, ...repoQuery } = queryOptions;

  const selectFields = repoQuery.select && Object.keys(repoQuery.select).length > 0
    ? repoQuery.select
    : {
        id: true,
        name: true,
        motorBodyTypeId: true,
        isActive: true,
        isDeleted: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
        bodyType: { select: { id: true, name: true } },
      };

  const [items, totalItems] = await this.repo.runInTransaction(async () => [
    await this.repo.findAll<MotorBodyStyle>('motorBodyStyle', {
      where: repoQuery.where,
      skip: repoQuery.skip,
      take: repoQuery.take,
      orderBy: repoQuery.orderBy,
      select: selectFields,
    }),
    await this.repo.count<MotorBodyStyle>('motorBodyStyle', repoQuery.where),
  ]);

  return {
    items,
    totalItems,
    currentPage: page,
    totalPages: Math.ceil(totalItems / limit),
  };
}




 async deleteBodyStyle(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : [ids].filter(Boolean);

  const existing = await this.repo.findAll<MotorBodyStyle>('motorBodyStyle', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(bs => bs.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Body Style(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
    );
  }

  await Promise.all(
    foundIds.map(id =>
      this.repo.update<MotorBodyStyle, Partial<MotorBodyStyle>>(
        'motorBodyStyle',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );


}



}
