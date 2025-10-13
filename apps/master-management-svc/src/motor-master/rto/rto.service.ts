import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class RtoService {
   constructor(
        private readonly prisma: PrismaService
      ) { }
     
 async createRTO(dto: CreateRTODto) {
  try {
    const [city, district, state] = await Promise.all([
      this.prisma.generalCity.findUnique({ where: { id: dto.cityId }, select: { iplCityId: true, name: true } }),
      this.prisma.generalDistrict.findUnique({ where: { id: dto.districtId }, select: { iplDistrictId: true, name: true } }),
      this.prisma.generalState.findUnique({ where: { id: dto.stateId }, select: { iplStateId: true, name: true } }),
    ]);

    if (!city || !district || !state) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced City, District, or State not found`,
      });
    }

    const [rtoRegion, rtoZone] = await Promise.all([
      this.prisma.motorKeyValueStore.findUnique({ where: { id: dto.rtoRegionId }, select: { iplId: true } }),
      this.prisma.motorKeyValueStore.findUnique({ where: { id: dto.rtoZoneId }, select: { iplId: true } }),
    ]);

    if (!rtoRegion || !rtoZone) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced RTO Region or Zone not found`,
      });
    }

    const iplRtoId = await generateIplId({
      prefixSource: dto.displayName,
      model: this.prisma.motorRto,
      fieldName: 'iplRtoId',
    });

    const rto = await this.prisma.motorRto.create({
      data: {
        iplRtoId,
        name: dto.name,
        rtoCode: dto.rtoCode,
        cityId: dto.cityId,
        districtId: dto.districtId,
        stateId: dto.stateId,
        iplCityId: city.iplCityId,
        iplDistrictId: district.iplDistrictId,
        iplStateId: state.iplStateId,
        displayName: dto.displayName ?? `${dto.name} - ${city.name}`,
        rtoRegionId: dto.rtoRegionId,
        iplRtoRegionId: rtoRegion.iplId,
        rtoZoneId: dto.rtoZoneId,
        iplRtoZoneId: rtoZone.iplId,
        active: dto.active ?? true,
      },
    });

    return rto;
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}

 
  async listRTOAll() {
   const rtos = await this.prisma.motorRto.findMany({
     include: {
       city: true,
       district: true,
       state: true,
       rtoRegion: true,
       rtoZone: true,
     },
   });
 
   if (rtos.length === 0) {
     throw new NotFoundException('No RTO value found');
   }
 
   const items = rtos.map(rto => ({
     id: rto.id,
     name: rto.name,
     displayName: rto.displayName,
     active: rto.active,
     deleted: rto.deleted,
     cityId: rto.cityId,
     districtId: rto.districtId,
     stateId: rto.stateId,
     iplRtoId: rto.iplRtoId,
     iplCityId: rto.iplCityId,
     iplDistrictId: rto.iplDistrictId,
     iplStateId: rto.iplStateId,
     rtoRegionId: rto.rtoRegionId,
     iplRtoRegionId: rto.iplRtoRegionId,
     rtoZoneId: rto.rtoZoneId,
     iplRtoZoneId: rto.iplRtoZoneId,
     city: rto.city ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName } : null,
     district: rto.district ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName } : null,
     state: rto.state ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName } : null,
     rtoRegion: rto.rtoRegion ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName } : null,
     rtoZone: rto.rtoZone ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName } : null,
   }));
   return {
     items,
     total: items.length,
   };
 }
 
 
  async getRTO(id: string) {
   const rto = await this.prisma.motorRto.findUnique({
     where: { id },
     include: {
       city: true,       // include city details
       district: true,   // include district details
       state: true,      // include state details
       rtoRegion: true,  // include RTO region details
       rtoZone: true,    // include RTO zone details
     },
   });
 
   if (!rto) throw new NotFoundException(`RTO with ID ${id} not found`);
 
   return {
     id: rto.id,
     displayName: rto.displayName,
     name: rto.name,
     rtoCode: rto.rtoCode,
     active: rto.active,
     deleted: rto.deleted,
     iplRtoId: rto.iplRtoId,
     iplCityId: rto.iplCityId,
     iplDistrictId: rto.iplDistrictId,
     iplStateId: rto.iplStateId,
     rtoRegionId: rto.rtoRegionId,
     iplRtoRegionId: rto.iplRtoRegionId,
     rtoZoneId: rto.rtoZoneId,
     iplRtoZoneId: rto.iplRtoZoneId,
     city: rto.city
       ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
       : null,
     district: rto.district
       ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
       : null,
     state: rto.state
       ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
       : null,
     rtoRegion: rto.rtoRegion
       ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName }
       : null,
     rtoZone: rto.rtoZone
       ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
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
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = pagination;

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

  const query: any = { where, orderBy };

  if (dropdown && select) {
    query.select = select;
  }

  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  let items: any[];
  let total: number;

  if (dropdown) {
    // For dropdown mode - just get the items with selected fields
    items = await this.prisma.motorRto.findMany(query);
    total = items.length;
  } else {
    // For paginated mode - get items with relationships and count
    [items, total] = await this.prisma.$transaction([
      this.prisma.motorRto.findMany({
        ...query,
        include: {
          city: true,
          district: true,
          state: true,
          rtoRegion: true,
          rtoZone: true,
        },
      }),
      this.prisma.motorRto.count({ where }), // Fixed: count from motorRto table
    ]);
  }

  // Transform the response for non-dropdown mode
  const responseItems = items.map((rto) => {
    if (dropdown) return rto; // Return as-is for dropdown

    return {
      id: rto.id,
      displayName: rto.displayName,
      name: rto.name,
      rtoCode: rto.rtoCode,
      active: rto.active,
      deleted: rto.deleted,
      iplRtoId: rto.iplRtoId,
      iplCityId: rto.iplCityId,
      iplDistrictId: rto.iplDistrictId,
      iplStateId: rto.iplStateId,
      rtoRegionId: rto.rtoRegionId,
      iplRtoRegionId: rto.iplRtoRegionId,
      rtoZoneId: rto.rtoZoneId,
      iplRtoZoneId: rto.iplRtoZoneId,
      createdBy: rto.createdBy,
      updatedBy: rto.updatedBy,
      createdAt: rto.createdAt,
      updatedAt: rto.updatedAt,
      city: rto.city
        ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
        : null,
      district: rto.district
        ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
        : null,
      state: rto.state
        ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
        : null,
      rtoRegion: rto.rtoRegion
        ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName }
        : null,
      rtoZone: rto.rtoZone
        ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName }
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
     // Find existing RTO
     const existing = await this.prisma.motorRto.findUnique({ where: { id } });
 
     if (!existing) {
       throw new RpcException({
         code: status.NOT_FOUND,
         message: `RTO with ID ${id} not found`,
       });
     }
 
     // Update RTO
     return this.prisma.motorRto.update({
       where: { id },
       data: {
         displayName: dto.displayName ?? existing.displayName,
         cityId: dto.cityId ?? existing.cityId,
         districtId: dto.districtId ?? existing.districtId,
         stateId: dto.stateId ?? existing.stateId,
         iplCityId: dto.iplCityId ?? existing.iplCityId,
         iplDistrictId: dto.iplDistrictId ?? existing.iplDistrictId,
         iplStateId: dto.iplStateId ?? existing.iplStateId,
         active: dto.active ?? existing.active,
         updatedAt: new Date(),
       },
     });
   }
 
 
 
 
   async deleteRTO(ids: string[] | string) {
      const idArray = Array.isArray(ids) ? ids : [ids];
    const existing = await this.prisma.motorRto.findMany({
      where: { 
      id: { in: idArray },
      deleted: false 
    },
    });
const foundIds = existing.map(rto => rto.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Key Value Category with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

    // Soft delete instead of hard delete
    await this.prisma.motorRto.updateMany({
      where: { 
      id: { in: foundIds } 
    },     data: { 
      deleted: true,
      updatedAt: new Date() 
    },
    });

    return { message: ` Deleted successfully` };
  }

 
 
  async RTOSearch(dto: SearchGeneralRTODto) {
   const { page = 1, limit = 10, search } = dto;
   const skip = (page - 1) * limit;
   const where: any = { deleted: false };
 
   if (search && search.trim() !== '') {
     const term = search.trim();
     where.OR = [
       { displayName: { contains: term, mode: 'insensitive' } },
       { iplRtoId: { contains: term, mode: 'insensitive' } },
       { iplCityId: { contains: term, mode: 'insensitive' } },
       { iplDistrictId: { contains: term, mode: 'insensitive' } },
       { iplStateId: { contains: term, mode: 'insensitive' } },
     ];
   }
 
   const [rtoItems, total] = await this.prisma.$transaction([
     this.prisma.motorRto.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
       include: {
         city: true,
         district: true,
         state: true,
         rtoRegion: true,
         rtoZone: true,
       },
     }),
     this.prisma.motorRto.count({ where }),
   ]);
 
   const items = rtoItems.map((rto) => ({
     id: rto.id,
     displayName: rto.displayName,
     name: rto.name,
     rtoCode: rto.rtoCode,
     active: rto.active,
     deleted: rto.deleted,
     iplRtoId: rto.iplRtoId,
     iplCityId: rto.iplCityId,
     iplDistrictId: rto.iplDistrictId,
     iplStateId: rto.iplStateId,
     rtoRegionId: rto.rtoRegionId,
     iplRtoRegionId: rto.iplRtoRegionId,
     rtoZoneId: rto.rtoZoneId,
     iplRtoZoneId: rto.iplRtoZoneId,
     city: rto.city
       ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
       : null,
     district: rto.district
       ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
       : null,
     state: rto.state
       ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
       : null,
     rtoRegion: rto.rtoRegion
       ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName}
       : null,
     rtoZone: rto.rtoZone
       ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
       : null,
   }));
 
   return { items, total, page, limit };
 }
 
 
}
