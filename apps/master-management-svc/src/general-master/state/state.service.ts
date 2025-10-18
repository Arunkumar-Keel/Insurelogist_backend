import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto } from './dto/state.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralCountry } from '../country/interface/country.interface';
import { GeneralState } from './interface/state.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class StateService {
  private readonly repo: RepositoryService;
 
     constructor(private readonly prisma: PrismaService) {
         this.repo = new RepositoryService(prisma);
     }

  async createGeneralState(dto: CreateGeneralStateDto) {
  // Check if the referenced country exists
  const country = await this.repo.findFirst<GeneralCountry>('generalCountry', {
    id: dto.countryId,
    isDeleted: false,
  });

  if (!country) {
    return ResponseFactory.notFound(
     ResponseMessages.GENERAL_COUNTRY.NOT_FOUND
    );
  }

  // Check for duplicate state in the same country
  const existingState = await this.repo.findFirst<GeneralState>('generalState', {
    name: dto.name,
    code: dto.code,
    countryId: dto.countryId,
    isDeleted: false,
  });

  if (existingState) {
    return ResponseFactory.conflict(
     ResponseMessages.GENERAL_STATE.ALREADY_EXISTS);
  }

  const displayName = dto.code ? `${dto.name} - ${dto.code}` : dto.name;

  const newState = await this.repo.create<GeneralState, Partial<GeneralState>>(
    'generalState',
    {
      countryId: dto.countryId,
      name: dto.name,
      code: dto.code ?? '',
      displayName,
      isActive: dto.isActive ?? true,
    }
  );

return newState
}


 

 async getState(id: string) {
  const state = await this.repo.findFirst<GeneralState>('generalState', {
    id,
    isDeleted: false,
  });

  if (!state) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
  }
  const country = state.countryId
    ? await this.repo.findFirst<GeneralCountry>('generalCountry', {
        id: state.countryId,
        isDeleted: false,
      })
    : undefined;

  const formattedCountry = country && {
    id: country.id,
    name: country.name,
    code: country.code,
    displayName: country.displayName,
    isActive: country.isActive,
  };
  return {
    id: state.id,
    countryId: state.countryId,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    isActive: state.isActive,
    isDeleted: state.isDeleted,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
    country: formattedCountry,
  };
}



async listState(
  page: number,
  limit: number,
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
  const queryOptions = buildQueryOptions({
    entityName: 'state',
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

  const selectFields = dropdown
    ? Object.fromEntries((DROPDOWN_FIELDS['state'] || []).map(f => [f, true]))
    : repoQuery.select ?? {
        id: true,
        countryId: true,
        name: true,
        code: true,
        displayName: true,
        isActive: true,
        isDeleted: true,
        createdAt: true,
        updatedAt: true,
      };

  if (dropdown) {
    const items = await this.repo.findAll<GeneralState>('generalState', {
      where: repoQuery.where,
      orderBy: repoQuery.orderBy,
      select: selectFields,
    });

    return {
      items: items.map(s => {
        const obj: Record<string, any> = {};
        Object.keys(selectFields).forEach(key => {
          obj[key] = (s as any)[key];
        });
        return obj;
      }),
      total: items.length,
      currentPage: 1,
      totalPages: 1,
      limit: items.length,
    };
  }

  const [items, total] = await this.repo.runInTransaction(async () => [
    await this.repo.findAll<GeneralState>('generalState', {
      where: repoQuery.where,
      skip: repoQuery.skip,
      take: repoQuery.take,
      orderBy: repoQuery.orderBy,
      select: selectFields,
    }),
    await this.repo.count<GeneralState>('generalState', repoQuery.where),
  ]);

  const countryIds = Array.from(new Set(items.map(s => s.countryId).filter(Boolean)));
  const countries = await this.repo.findAll<GeneralCountry>('generalCountry', {
    where: { id: { in: countryIds }, isDeleted: false },
    select: Object.fromEntries((DROPDOWN_FIELDS['country'] || []).map(f => [f, true])),
  });

  const mappedItems = items.map(s => ({
    ...s,
    createdAt: s.createdAt?.toISOString() ?? null,
    updatedAt: s.updatedAt?.toISOString() ?? null,
    country: s.countryId ? countries.find(c => c.id === s.countryId) ?? null : null,
  }));

  const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

  return {
    items: mappedItems,
    total,
    currentPage: page,
    totalPages,
    limit,
  };
}



async updateState(id: string, dto: UpdateGeneralStateDto) {
    const existing = await this.repo.findFirst<GeneralState>('generalState', {
        id,
        isDeleted: false,
    });

    if (!existing) {
        return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
    }

    if ((dto.name && dto.name !== existing.name) || (dto.code && dto.code !== existing.code)) {
        const duplicate = await this.repo.findFirst<GeneralState>('generalState', {
            name: dto.name ?? existing.name,
            code: dto.code ?? existing.code,
            isDeleted: false,
        });

        if (duplicate) {
            return ResponseFactory.conflict(ResponseMessages.GENERAL_STATE.ALREADY_EXISTS);
        }
    }

    const finalName = dto.name ?? existing.name;
    const finalCode = dto.code ?? existing.code;
    const displayName = finalCode ? `${finalName} - ${finalCode}` : finalName;

    const updated = await this.repo.update<GeneralState, Partial<GeneralState>>(
        'generalState',
        { id },
        {
            name: finalName,
            code: finalCode,
            displayName,
            isActive: dto.isActive ?? existing.isActive,
        }
    );

    return updated;
}

 async deleteState(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  if (idArray.length === 0) {
    return ResponseFactory.validationError([
      { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' }
    ]);
  }

  const existing = await this.repo.findAll<GeneralState>('generalState', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(state => state.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `States with IDs ${notFoundIds.join(', ')} not found or already deleted`
    );
  }

  // Soft delete states
  await Promise.all(
    foundIds.map(id =>
      this.repo.update<GeneralState, Partial<GeneralState>>(
        'generalState',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );

  
}





//   async stateSearch(dto: SearchGeneralStateDto) {
//     const { page = 1, limit = 10, search } = dto;
//     const skip = (page - 1) * limit;
//     const where: any = { deleted: false };

//     if (search && search.trim() !== '') {
//       const term = search.trim();
//       where.OR = [
//         { name: { contains: term, mode: 'insensitive' } },
//         { code: { contains: term, mode: 'insensitive' } },
//         { displayName: { contains: term, mode: 'insensitive' } },
//       ];
//     }

//     const [states, total] = await this.prisma.$transaction([
//       this.prisma.generalState.findMany({
//         skip,
//         take: limit,
//         where,
//         orderBy: { createdAt: 'desc' },
//         include: { country: true },
//       }),
//       this.prisma.generalState.count({ where }),
//     ]);

//     const items = states.map(state => ({
//       id: state.id,
//       iplStateId: state.iplStateId,
//       iplCountryId: state.iplCountryId,
//       countryId: state.countryId,
//       name: state.name,
//       code: state.code,
//       displayName: state.displayName,
//       active: state.active,
//       createdBy: state.createdBy,
//       updatedBy: state.updatedBy,
//       deleted: state.deleted,
//       createdAt: state.createdAt,
//       updatedAt: state.updatedAt,
//       country: state.country
//         ? {
//           id: state.country.id,
//           name: state.country.name,
//           code: state.country.code,
//           displayName: state.country.displayName,
//           active: state.country.active,
//         }
//         : null,
//     }));

//     return {
//       items,
//       total,
//       page,
//       limit,
//       totalPages: Math.ceil(total / limit)
//     };
//   }
}