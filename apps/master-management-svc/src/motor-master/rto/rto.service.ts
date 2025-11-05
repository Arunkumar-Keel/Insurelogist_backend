import { Injectable } from '@nestjs/common';
import { CreateRTODto, UpdateRTODto } from './dto/rto.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class RtoService {
   private readonly repo: RepositoryService;
       
           constructor(private readonly prisma: PrismaService) {
               this.repo = new RepositoryService(prisma);
           }
 async createRTO(dto: CreateRTODto) {
  const city = await this.repo.findOne<{ id: string; name: string; isDeleted: boolean }>(
    'generalCity',
    { id: dto.cityId, isDeleted: false },
    { name: true }
  );
  
  if (!city) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
  }
  const [rtoRegion, rtoZone] = await Promise.all([
    this.repo.findOne('motorKeyValueStore', { id: dto.rtoRegionId, isDeleted: false }),
    this.repo.findOne('motorKeyValueStore', { id: dto.rtoZoneId, isDeleted: false }),
  ]);

  if (!rtoRegion || !rtoZone) {
    return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.RTO_NOT_FOUND);
  }
const existingCity = await this.repo.findFirst('motorRto', {
    name: dto.name,
    isDeleted: false,
  });

  if (existingCity) {
    return ResponseFactory.conflict(ResponseMessages.MOTOR_RTO.ALREADY_EXISTS
    );
  }
  const rtoData = {
    name: dto.name,
    rtoCode: dto.rtoCode,
    cityId: dto.cityId,
    displayName:  `${dto.name} - ${city.name}`,
    rtoRegionId: dto.rtoRegionId,
    rtoZoneId: dto.rtoZoneId,
    isActive: dto.isActive ?? true,
    isDeleted: false,
  };

  const rto = await this.repo.create('motorRto', rtoData);

  return rto;
}



 
 
async getRTO(id: string) {
  const rto = await this.repo.findOne<any>(
    'motorRto',
    { id, isDeleted: false },
    {
      id: true,
      name: true,
      displayName: true,
      rtoCode: true,
      isActive: true,
      isDeleted: true,
      createdAt: true,
      updatedAt: true,
      rtoRegionId: true,
      rtoZoneId: true,
      cityId: true,
      city: {
        select: {
          id: true,
          name: true,
          displayName: true,
          district: {
            select: {
              id: true,
              name: true,
              displayName: true,
              state: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  country: {
                    select: {
                      id: true,
                      name: true,
                      displayName: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      rtoRegion: { select: { id: true, keyName: true } },
      rtoZone: { select: { id: true, keyName: true } },
    }
  );

  if (!rto) {
    return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.NOT_FOUND);
  }

  return {
    id: rto.id,
    name: rto.name,
    displayName: rto.displayName,
    rtocode: rto.rtoCode,
    isActive: rto.isActive,
    isDeleted: rto.isDeleted,
    createdAt: rto.createdAt,
    updatedAt: rto.updatedAt,
    rtoRegionId: rto.rtoRegionId,
    rtoZoneId: rto.rtoZoneId,
    cityId: rto.cityId,

    city: rto.city
      ? {
          id: rto.city.id,
          name: rto.city.name,
          displayName: rto.city.displayName,
          district: rto.city.district
            ? {
                id: rto.city.district.id,
                name: rto.city.district.name,
                displayName: rto.city.district.displayName,
                state: rto.city.district.state
                  ? {
                      id: rto.city.district.state.id,
                      name: rto.city.district.state.name,
                      displayName: rto.city.district.state.displayName,
                      country: rto.city.district.state.country
                        ? {
                            id: rto.city.district.state.country.id,
                            name: rto.city.district.state.country.name,
                            displayName:
                              rto.city.district.state.country.displayName,
                          }
                        : null,
                    }
                  : null,
              }
            : null,
        }
      : null,

    rtoRegion: rto.rtoRegion
      ? {
          id: rto.rtoRegion.id,
          keyName: rto.rtoRegion.keyName,
        }
      : null,

    rtoZone: rto.rtoZone
      ? {
          id: rto.rtoZone.id,
          keyName: rto.rtoZone.keyName,
        }
      : null,
  };
}



 
async listRTO(pagination: {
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
    sortBy,
    sortOrder,
    searchTerm,
    dropdown = false,
  } = pagination;

  // Build query options
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'rto',
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    page,
    limit,
    dropdown,
  });

  // Base query
  const repoQuery: any = { where, orderBy };

  if (!dropdown) {
    if (take) repoQuery.take = take;
    if (skip) repoQuery.skip = skip;
    repoQuery.include = {
      city: {
        select: {
          id: true,
          name: true,
          displayName: true,
          district: {
            select: {
              id: true,
              name: true,
              displayName: true,
              state: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  country: {
                    select: {
                      id: true,
                      name: true,
                      displayName: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      rtoRegion: { select: { id: true, keyName: true } },
      rtoZone: { select: { id: true, keyName: true } },
    };
  } else if (select) {
    repoQuery.select = select;
  }

  // Fetch data
  const items = await this.repo.findAll<any>('motorRto', repoQuery);
  const total = dropdown ? items.length : await this.repo.count('motorRto', where);

  // Format response
  const responseItems = items.map((rto) => {
    if (dropdown) return rto;

    return {
      id: rto.id,
      displayName: rto.displayName,
      name: rto.name,
      rtoCode: rto.rtoCode,
      isActive: rto.isActive,
      deleted: rto.isDeleted,
      iplRtoId: rto.iplRtoId,
      iplCityId: rto.iplCityId,
      rtoRegionId: rto.rtoRegionId,
      rtoZoneId: rto.rtoZoneId,
      createdBy: rto.createdBy,
      updatedBy: rto.updatedBy,
      createdAt: rto.createdAt,
      updatedAt: rto.updatedAt,

      city: rto.city
        ? {
            id: rto.city.id,
            name: rto.city.name,
            displayName: rto.city.displayName,
            district: rto.city.district
              ? {
                  id: rto.city.district.id,
                  name: rto.city.district.name,
                  displayName: rto.city.district.displayName,
                  state: rto.city.district.state
                    ? {
                        id: rto.city.district.state.id,
                        name: rto.city.district.state.name,
                        displayName: rto.city.district.state.displayName,
                        country: rto.city.district.state.country
                          ? {
                              id: rto.city.district.state.country.id,
                              name: rto.city.district.state.country.name,
                              displayName:
                                rto.city.district.state.country.displayName,
                            }
                          : null,
                      }
                    : null,
                }
              : null,
          }
        : null,

      rtoRegion: rto.rtoRegion
        ? {
            id: rto.rtoRegion.id,
            keyName: rto.rtoRegion.keyName,
          }
        : null,

      rtoZone: rto.rtoZone
        ? {
            id: rto.rtoZone.id,
            keyName: rto.rtoZone.keyName,
          }
        : null,
    };
  });

  return {
    items: responseItems,
    total,
    page: dropdown ? 0 : page,
    limit: dropdown ? items.length : limit,
  };
}



 
 
 
async updateRTO(id: string, dto: UpdateRTODto) {
  const existing = await this.repo.findOne<any>('motorRto', { id, isDeleted: false });

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.NOT_FOUND);
  }

  const cityIdToUse = dto.cityId ?? existing.cityId;
  const city = await this.repo.findOne<any>('generalCity', { id: cityIdToUse, isDeleted: false });

  if (!city) {
    return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
  }

  const updatedDisplayName =`${dto.name ?? existing.name} - ${city.name}`;

  const updateData: Partial<any> = {
    name: dto.name ?? existing.name,
    rtoCode: dto.rtoCode ?? existing.rtoCode,
    displayName: updatedDisplayName,
    cityId: cityIdToUse,
    isActive: dto.isActive ?? existing.isActive,
    updatedAt: new Date(),
  };

const updatedRTO = await this.repo.update<any, Partial<any>>(
  'motorRto',
  { id },
  updateData
);

  return updatedRTO
}


 
 
 
 async deleteRTO(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  if (idArray.length === 0) {
    return ResponseFactory.validationError([
      { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
    ]);
  }
  const existing = await this.repo.findAll<any>('motorRto', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  const foundIds = existing.map(rto => rto.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `RTOs with IDs ${notFoundIds.join(', ')} not found or already deleted`
    );
  }
  await Promise.all(
    foundIds.map(id =>
      this.repo.update<any, Partial<any>>(
        'motorRto',
        { id },
        { isDeleted: true, updatedAt: new Date() }
      )
    )
  );

}


 
 
//   async RTOSearch(dto: SearchGeneralRTODto) {
//    const { page = 1, limit = 10, search } = dto;
//    const skip = (page - 1) * limit;
//    const where: any = { deleted: false };
 
//    if (search && search.trim() !== '') {
//      const term = search.trim();
//      where.OR = [
//        { displayName: { contains: term, mode: 'insensitive' } },
//        { iplRtoId: { contains: term, mode: 'insensitive' } },
//        { iplCityId: { contains: term, mode: 'insensitive' } },
//        { iplDistrictId: { contains: term, mode: 'insensitive' } },
//        { iplStateId: { contains: term, mode: 'insensitive' } },
//      ];
//    }
 
//    const [rtoItems, total] = await this.prisma.$transaction([
//      this.prisma.motorRto.findMany({
//        skip,
//        take: limit,
//        where,
//        orderBy: { createdAt: 'desc' },
//        include: {
//          city: true,
//          district: true,
//          state: true,
//          rtoRegion: true,
//          rtoZone: true,
//        },
//      }),
//      this.prisma.motorRto.count({ where }),
//    ]);
 
//    const items = rtoItems.map((rto) => ({
//      id: rto.id,
//      displayName: rto.displayName,
//      name: rto.name,
//      rtoCode: rto.rtoCode,
//      active: rto.active,
//      deleted: rto.deleted,
//      iplRtoId: rto.iplRtoId,
//      iplCityId: rto.iplCityId,
//      iplDistrictId: rto.iplDistrictId,
//      iplStateId: rto.iplStateId,
//      rtoRegionId: rto.rtoRegionId,
//      iplRtoRegionId: rto.iplRtoRegionId,
//      rtoZoneId: rto.rtoZoneId,
//      iplRtoZoneId: rto.iplRtoZoneId,
//      city: rto.city
//        ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
//        : null,
//      district: rto.district
//        ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
//        : null,
//      state: rto.state
//        ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
//        : null,
//      rtoRegion: rto.rtoRegion
//        ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName}
//        : null,
//      rtoZone: rto.rtoZone
//        ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
//        : null,
//    }));
 
//    return { items, total, page, limit };
//  }
 
 
}
