import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerCityService {
    constructor(private readonly prisma: PrismaService,
          private readonly insurerValidationService: InsurerValidationService,
      
    ) {}
  onModuleInit() {
  }

 // Create a new city
 async createCity(dto: CreateInsurerCityDto) {
  try { 
   await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
   await this.insurerValidationService.verifyCity(dto.iplCityId);

    return await this.prisma.insurerCity.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplCityId: dto.iplCityId,
        insurerDistrictId: dto.insurerDistrictId,
        districtId: dto.districtId,
        name: dto.name,
        insurerCityId: dto.insurerCityId,
      },
    });
  } catch (error: any) {
    // Unique constraint violation
    if (error.code === 'P2002') {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: 'City with this name already exists in the district',
      });
    }

    // Foreign key violation (e.g., district/country does not exist)
    if (error.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced entity does not exist: ${error.meta?.field_name || 'unknown field'}`,
      });
    }

    // General fallback
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Internal server error',
    });
  }
}

  // Get city by ID
  async getCity(id: string) {
    const city = await this.prisma.insurerCity.findUnique({
      where: { id },
      include: { district: true },
    });

    if (!city || city.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    return city;
  }

  // List cities with pagination
async listCity(
  page = 0,
  limit = 0,
  filters: {
    insurerDistrictId?: string;
    districtId?: string;
    iplInsurerId?: string;
    name?: string;
    active?: boolean;
    deleted?: boolean;
    stateId?: string; 
    countryId?: string; 
  } = {},
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const currentPage = page && page > 0 ? page : 1;
  const currentLimit = limit && limit > 0 ? limit : 10;
  
  const skip = (currentPage - 1) * currentLimit;

  const where: any = { 
    deleted: false,
    ...(filters.insurerDistrictId && { insurerDistrictId: filters.insurerDistrictId }),
    ...(filters.districtId && { districtId: filters.districtId }),
    ...(filters.iplInsurerId && { iplInsurerId: filters.iplInsurerId }),
    ...(filters.name && { name: { contains: filters.name, mode: 'insensitive' } }),
    ...(filters.active !== undefined && { active: filters.active }),
  };

  if (filters.stateId || filters.countryId) {
    where.district = {};
    
    if (filters.stateId) {
      where.district.stateId = filters.stateId;
    }
    
    if (filters.countryId) {
      where.district.state = {
        countryId: filters.countryId
      };
    }
  }
  
  if (searchTerm) {
    where.OR = [
      { name: { contains: searchTerm, mode: 'insensitive' } },
      { insurerCityId: { contains: searchTerm, mode: 'insensitive' } },
    ];
  }

  const include = {
    district: { 
      select: { 
        id: true, 
        name: true,
        state: {
          select: {
            id: true,
            name: true,
            country: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      } 
    },
  };

  if (dropdown) {
    const items = await this.prisma.insurerCity.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      include,
    });
    
    return {
      items: items.map(i => ({ 
        id: i.id, 
        name: i.name,
        insurerCityId: i.insurerCityId,
      })),
      totalItems: items.length,
      currentPage: 1,
      totalPages: 1,
    };
  }

  const [items, totalItems] = await Promise.all([
    this.prisma.insurerCity.findMany({
      skip,
      take: currentLimit,
      where,
      orderBy: { [sortBy]: sortOrder },
      include,
    }),
    this.prisma.insurerCity.count({ where }),
  ]);

  return {
    items,
    totalItems,
    currentPage: currentPage,
    totalPages: Math.ceil(totalItems / currentLimit),
  };
}


  // Update a city
  async updateCity(id: string, dto: UpdateInsurerCityDto) {
    const existing = await this.prisma.insurerCity.findUnique({ where: { id } });
    if (!existing || existing.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    // Optional: check for duplicate name in same district
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCity.findFirst({
        where: {
          name: dto.name,
          insurerDistrictId: dto.insurerDistrictId ?? existing.insurerDistrictId,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `City with name "${dto.name}" already exists in this district`,
        });
      }
    }

    return this.prisma.insurerCity.update({
      where: { id },
      data: { ...dto },
    });
  }

  // Soft delete a city
  async deleteCity(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];
 const existing = await this.prisma.insurerCity.findMany({
    where: { 
      id: { in: idArray },
      deleted: false,
    },
  });
 const foundIds = existing.map(state => state.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));
 if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `City with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }
     await this.prisma.insurerCity.updateMany({
    where: { id: { in: idArray } },
    data: { deleted: true },
  });
   

   

     };
    
}
