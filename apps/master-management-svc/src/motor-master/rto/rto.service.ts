import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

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
 
 
  async listRTO(
   page: number,
   limit: number,
   filters: {
     active?: boolean;
     deleted?: boolean;
     createdBy?: string;
     updatedBy?: string;
     cityId?: string;
     districtId?: string;
     stateId?: string;
     iplRtoId?: string;
     displayName?: string; 
   }
 ): Promise<{ items: any[]; total: number }> {
   const where: any = {};
 
   // Basic filters
   if (filters.active !== undefined) where.active = filters.active;
   if (filters.deleted !== undefined) where.deleted = filters.deleted;
   if (filters.createdBy) where.createdBy = filters.createdBy;
   if (filters.updatedBy) where.updatedBy = filters.updatedBy;
 
   // Location filters
   if (filters.cityId) where.cityId = filters.cityId;
   if (filters.districtId) where.districtId = filters.districtId;
   if (filters.stateId) where.stateId = filters.stateId;
 
   // IPL RTO filter
   if (filters.iplRtoId) where.iplRtoId = filters.iplRtoId;
 
   // Partial search on display name
   if (filters.displayName) {
     where.displayName = { contains: filters.displayName, mode: 'insensitive' };
   }
 
   const skip = (page - 1) * limit;
 
   const [rtoItems, total] = await this.prisma.$transaction([
     this.prisma.motorRto.findMany({
       where,
       skip,
       take: limit,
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
 
   // Map to structured response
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
       ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName }
       : null,
     rtoZone: rto.rtoZone
       ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName }
       : null,
   }));
 
   return { items, total };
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
 
 
 
 
   async deleteRTO(id: string) {
 
     const existing = await this.prisma.motorRto.findUnique({
       where: { id },
     });
 
     if (!existing) throw new NotFoundException(`RTO with ID ${id} not found`);
 
     await this.prisma.motorRto.delete({
       where: { id },
     });
 
     return { message: `RTO with ID ${id} deleted successfully` };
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
