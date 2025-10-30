import { Injectable } from '@nestjs/common';
import { CreateInsurerDto, UpdateInsurerDto } from '../../motor-master/dtos/insurer-master.dto';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../../prisma/prisma.service';
import { ResponseFactory } from '@app/shared';
import { GeneralInsurer } from './interface/general-insurer.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralInsurerService {
   private readonly repo: RepositoryService;
  
      constructor(private readonly prisma: PrismaService) {
          this.repo = new RepositoryService(prisma);
      }
 async createInsurerMaster(dto: CreateInsurerDto) {
  const existing = await this.repo.findFirst('generalInsurer', {
    companyName: dto.companyName,
    isDeleted: false,
  });

  if (existing) {
    return ResponseFactory.conflict(`Insurer with name "${dto.companyName}" already exists`);
  }

  const newInsurer = await this.repo.create('generalInsurer', {
    companyName: dto.companyName,
    companyCode: dto.companyCode,
    companyType: dto.companyType,
    websiteUrl: dto.websiteUrl,
    sortOrder: dto.sortOrder ?? 0,
    isActive: dto.isActive ?? true,
    isDeleted: dto.deleted ?? false,
    createdBy: dto.createdBy,
  });

  return newInsurer;
}

  async getInsurerMaster(id: string) {
  const insurer = await this.repo.findFirst('generalInsurer', {
    id,
    isDeleted: false,
  });

  if (!insurer) {
    return ResponseFactory.notFound(`Insurer master with ID ${id} not found`);
  }
  return insurer;
}

  
  
  async updateInsurerMaster(dto: { id: string } & UpdateInsurerDto) {
  const existing = await this.repo.findFirst<GeneralInsurer>('generalInsurer', {
    id: dto.id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(`Insurer master with ID ${dto.id} not found`);
  }

  const updated = await this.repo.update<GeneralInsurer, Partial<GeneralInsurer>>(
    'generalInsurer',
    { id: dto.id },
    {
      companyName: dto.companyName ?? existing.companyName,
      companyCode: dto.companyCode ?? existing.companyCode,
      companyType: dto.companyType ?? existing.companyType,
      websiteUrl: dto.websiteUrl ?? existing.websiteUrl,
      sortOrder: dto.sortOrder ?? existing.sortOrder,
      isActive: dto.isActive ?? existing.isActive,
      isDeleted: dto.deleted ?? existing.isDeleted,
      updatedBy: dto.updatedBy,
      updatedAt: new Date(),
    }
  );

  return updated;
}


  async listInsurerMaster(filters: {
  page: number;
  limit: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  isDeleted: boolean;
  iplIntegrated?: boolean;
  dropdown?: boolean;
}) {
  const {
    page ,
    limit ,
    searchTerm,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    isActive,
    isDeleted = false,
    dropdown = false,
  } = filters;

  const enforcedFilters = {
    isDeleted,
    ...(isActive !== undefined && { isActive }),
  };

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'generalInsurer',
    filters: enforcedFilters,
    sortBy,
    sortOrder,
    searchTerm,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  let items: GeneralInsurer[] = [];
  let total = 0;

  if (dropdown && select) {
    items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
      where,
      select,
      orderBy,
    });
    total = items.length;
  } else {
    items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
      where,
      orderBy,
      take,
      skip,
    });
    total = await this.repo.count('generalInsurer', where);
  }

  return {
    items,
    totalItems: total,
    currentPage: dropdown ? 0 : page,
    totalPages: dropdown ? 0 : Math.ceil(total / limit),
  };
}


async deleteInsurerMaster(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existing = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(insurer => insurer.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Insurer(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
    );
  }

  await Promise.all(
    foundIds.map(id =>
      this.repo.update<GeneralInsurer, Partial<GeneralInsurer>>(
        'generalInsurer',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );


}


}
