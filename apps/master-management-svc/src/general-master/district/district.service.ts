import { Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralState } from '../state/interface/state.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralDistrict } from './interface/district.interface';
import { GeneralCountry } from '../country/interface/country.interface';

@Injectable()
export class DistrictService {
   private readonly repo: RepositoryService;
  
      constructor(private readonly prisma: PrismaService) {
          this.repo = new RepositoryService(prisma);
      }
  

 async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
  const state = await this.repo.findFirst<GeneralState>('generalState', {
    id: dto.stateId,
    isDeleted: false,
  });

  if (!state) {
    return ResponseFactory.notFound(
      ResponseMessages.GENERAL_STATE.NOT_FOUND,
    );
  }

  const existingDistrict = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
    name: dto.name,
    stateId: dto.stateId,
    isDeleted: false,
  });

  if (existingDistrict) {
    return ResponseFactory.conflict(
      ResponseMessages.GENERAL_DISTRICT.ALREADY_EXISTS,
    );
  }
  const displayName = `${dto.name} (${state.code})`;
  const newDistrict = await this.repo.create<GeneralDistrict, Partial<GeneralDistrict>>(
    'generalDistrict',
    {
      stateId: dto.stateId,
      name: dto.name,
      displayName,
      isActive: dto.isActive ?? true,
      createdBy: dto.createdBy,
    },
  );

 return newDistrict
}


  
 async getDistrict(id: string) {
  const district = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
    id,
    isDeleted: false,
  });

  if (!district) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
  }

  const state = district.stateId
    ? await this.repo.findFirst<GeneralState>('generalState', {
        id: district.stateId,
        isDeleted: false,
      })
    : undefined;

  const country =
    state?.countryId &&
    (await this.repo.findFirst<GeneralCountry>('generalCountry', {
      id: state.countryId,
      isDeleted: false,
    }));

  const formattedCountry = country && {
    id: country.id,
    name: country.name,
    code: country.code,
    displayName: country.displayName,
  };

  const formattedState = state && {
    id: state.id,
    countryId: state.countryId,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    country: formattedCountry,
  };

  return {
    id: district.id,
    stateId: district.stateId,
    name: district.name,
    displayName: district.displayName,
    isActive: district.isActive,
    createdBy: district.createdBy,
    updatedBy: district.updatedBy,
    createdAt: district.createdAt,
    updatedAt: district.updatedAt,
    state: formattedState,
  };
}



async listDistrict(
  page: number = 1,
  limit: number = 10,
  filters: Record<string, any> = {},
  sortBy: string = 'createdAt',
  sortOrder: 'asc' | 'desc' = 'desc',
  searchTerm?: string,
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  filters.isDeleted = false;

  const queryOptions = buildQueryOptions({
    entityName: 'district',
    filters,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'deleted',
  });
  const { dropdown: _unused, ...repoQuery } = queryOptions;

  const selectFields = dropdown
    ? Object.fromEntries((DROPDOWN_FIELDS['district'] || []).map(f => [f, true]))
    : {
        id: true,
        stateId: true,
        name: true,
        displayName: true,
        isActive: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
      };

  if (dropdown) {
    const items = await this.repo.findAll<GeneralDistrict>('generalDistrict', {
      where: repoQuery.where,
      orderBy: repoQuery.orderBy,
      select: selectFields,
    });

    return {
      items,
      total: items.length,
      currentPage: 1,
      totalPages: 1,
      limit: items.length,
    };
  }

  const [items, total] = await this.repo.runInTransaction(async () => [
    await this.repo.findAll<GeneralDistrict>('generalDistrict', {
      where: repoQuery.where,
      skip: repoQuery.skip,
      take: repoQuery.take,
      orderBy: repoQuery.orderBy,
      select: selectFields,
    }),
    await this.repo.count<GeneralDistrict>('generalDistrict', repoQuery.where),
  ]);

  const stateIds = Array.from(new Set(items.map(d => d.stateId).filter(Boolean)));
  const states = await this.repo.findAll<GeneralState>('generalState', {
    where: { id: { in: stateIds }, isDeleted: false },
    select: {
      id: true,
      countryId: true,
      name: true,
      code: true,
      displayName: true,
    },
  });

  const countryIds = Array.from(new Set(states.map(s => s.countryId).filter(Boolean)));
  const countries = await this.repo.findAll<GeneralCountry>('generalCountry', {
    where: { id: { in: countryIds }, isDeleted: false },
    select: {
      id: true,
      name: true,
      code: true,
      displayName: true,
    },
  });

  const mappedItems = items.map(d => {
    const state = states.find(s => s.id === d.stateId) || null;
    const country = state ? countries.find(c => c.id === state.countryId) || null : null;

    return {
      id: d.id,
      name: d.name,
      displayName: `${state?.name} (${state?.code})`, 
      isActive: d.isActive,
      createdBy: d.createdBy,
      updatedBy: d.updatedBy,
      createdAt: d.createdAt?.toISOString() ?? null,
      updatedAt: d.updatedAt?.toISOString() ?? null,
      state: state
        ? {
            id: state.id,
            name: state.name,
            code: state.code,
            displayName: state.displayName,
            country,
            isActive: state.isActive,
          }
        : null,
      country, 
    };
  });

  const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

  return {
    items: mappedItems,
    total,
    currentPage: page,
    totalPages,
    limit,
  };
}









 async updateDistrict(id: string, dto: UpdateGeneralDistrictDto) {
  const existing = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
    id,
    isDeleted: false,
  });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
  }

  const finalStateId = dto.stateId ?? existing.stateId;
  const finalName = dto.name ?? existing.name;

  if (dto.name && dto.name !== existing.name) {
    const duplicate = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
      stateId: finalStateId,
      name: dto.name,
      isDeleted: false,
    });

    if (duplicate && duplicate.id !== id) {
      return ResponseFactory.conflict(ResponseMessages.GENERAL_DISTRICT.ALREADY_EXISTS);
    }
  }

  const state = await this.repo.findFirst<GeneralState>('generalState', {
    id: finalStateId,
    isDeleted: false,
  });

  if (!state) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
  }

  const displayName = `${finalName} (${state.code})`;

  const updated = await this.repo.update<GeneralDistrict, Partial<GeneralDistrict>>(
    'generalDistrict',
    { id },
    {
      stateId: finalStateId,
      name: finalName,
      displayName,
      isActive: dto.isActive ?? existing.isActive,
    },
  );

  return updated;
}



 async deleteDistrict(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  if (idArray.length === 0) {
    return ResponseFactory.validationError([
      { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
    ]);
  }

  const existing = await this.repo.findAll<GeneralDistrict>('generalDistrict', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(d => d.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Districts with IDs ${notFoundIds.join(', ')} not found or already deleted`
    );
  }
  await Promise.all(
    foundIds.map(id =>
      this.repo.update<GeneralDistrict, Partial<GeneralDistrict>>(
        'generalDistrict',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );

}



//   async districtSearch(dto: SearchGeneralDistrictDto) {
//     const { page = 1, limit = 10, search } = dto;
//     const skip = (page - 1) * limit;

//     const where: any = { deleted: false };

//     if (search && search.trim() !== '') {
//       const term = search.trim();
//       where.OR = [
//         { name: { contains: term, mode: 'insensitive' } },
//         { displayName: { contains: term, mode: 'insensitive' } },
//       ];
//     }

//     const [districts, total] = await this.prisma.$transaction([
//       this.prisma.generalDistrict.findMany({
//         skip,
//         take: limit,
//         where,
//         orderBy: { createdAt: 'desc' },
//         include: { state: true },
//       }),
//       this.prisma.generalDistrict.count({ where }),
//     ]);

//     return {
//       items: districts.map(d => ({
//         id: d.id,
//         iplDistrictId: d.iplDistrictId,
//         iplStateId: d.iplStateId,
//         stateId: d.stateId,
//         name: d.name,
//         displayName: d.displayName,
//         active: d.active,
//         createdBy: d.createdBy,
//         updatedBy: d.updatedBy,
//         deleted: d.deleted,
//         state: d.state
//           ? {
//               id: d.state.id,
//               iplStateId: d.state.iplStateId,
//               name: d.state.name,
//               code: d.state.code,
//               displayName: d.state.displayName,
//             }
//           : null,
//       })),
//       total,
//       page,
//       limit,
//       totalPages: Math.ceil(total / limit),
//     };
//   }
}