import { Injectable } from '@nestjs/common';
import { CreateGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class CityService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

 async createGeneralCity(dto: CreateGeneralCityDto) {
  try {
    const district = await this.prisma.generalDistrict.findUnique({
      where: { id: dto.districtId },
      select: { name: true, iplDistrictId: true },
    });

    if (!district) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced district with ID ${dto.districtId} does not exist`,
      });
    }

    const iplCityId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalCity,
      fieldName: 'iplCityId',
    });

    const data = {
      iplCityId,
      districtId: dto.districtId,
      iplDistrictId: district.iplDistrictId, 
      name: dto.name,
      displayName: `${dto.name} - ${district.name}`,
      active: dto.active ?? true,
    };

    return await this.prisma.generalCity.create({ data });
  } catch (error: any) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(", ")
        : "field";

      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `GeneralCity with this ${target} already exists`,
      });
    }

    if (error.code === "P2003") {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced district with ID ${dto.districtId} does not exist`,
      });
    }

    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}

 

  async getCity(id: string) {
  const city = await this.prisma.generalCity.findUnique({
    where: { id, deleted: false },
    include: {
      district: {
        include: {
          state: {
            include: {
              country: true, // 👈 Include country
            },
          },
        },
      },
    },
  });

  if (!city) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `City with ID ${id} not found`,
    });
  }

  return {
    id: city.id,
    iplCityId: city.iplCityId,
    districtId: city.districtId,
    name: city.name,
    displayName: city.displayName,
    active: city.active,
    createdBy: city.createdBy,
    updatedBy: city.updatedBy,
    deleted: city.deleted,
    district: city.district
      ? {
          id: city.district.id,
          iplDistrictId: city.district.iplDistrictId,
          name: city.district.name,
          displayName: city.district.displayName,
          state: city.district.state
            ? {
                id: city.district.state.id,
                iplStateId: city.district.state.iplStateId,
                name: city.district.state.name,
                displayName: city.district.state.displayName,
                country: city.district.state.country
                  ? {
                      id: city.district.state.country.id,
                      iplCountryId: city.district.state.country.iplCountryId,
                      name: city.district.state.country.name,
                      displayName:
                        city.district.state.country.displayName,
                    }
                  : null,
              }
            : null,
        }
      : null,
  };
}



async listCity(
  page?: number,
  limit?: number,
  filters: Record<string, any> = {},
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage?: number;
  totalPages?: number;
  limit?: number;
}> {
  // Dropdown: ignore pagination
  if (dropdown) {
    const { where, orderBy, select } = buildQueryOptions({
      entityName: "city",
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown: true,
    });

    const items = await this.prisma.generalCity.findMany({
      where,
      orderBy,
      select,
    });

    return {
      items,
      total: items.length,
      currentPage: 0,
      totalPages: 0,
      limit: 0,
    };
  }

  // Normal paginated query
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
  const skip = (parsedPage - 1) * parsedLimit;

  const { where } = buildQueryOptions({
    entityName: "city",
    filters,
    sortBy,
    sortOrder,
    searchTerm,
  });

  const [items, total] = await Promise.all([
    this.prisma.generalCity.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: parsedLimit,
      include: {
        district: {
          include: {
            state: { include: { country: true } },
          },
        },
      },
    }),
    this.prisma.generalCity.count({ where }),
  ]);

  const totalPages = Math.ceil(total / parsedLimit);

  return {
    items,
    total,
    currentPage: parsedPage,
    totalPages,
    limit: parsedLimit,
  };
}


async getCityIplId(iplCityId: string) {
    const city = await this.prisma.generalCity.findFirst({
      where: { iplCityId }
    });
    if (!city) throw new RpcException(`District with IPL ID ${city} not found`);
    return city;
  }
  async updateCity(id: string, dto: UpdateGeneralCityDto) {
  const existing = await this.prisma.generalCity.findUnique({
    where: { id },
  });

  if (!existing || existing.deleted) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `City with ID ${id} not found`,
    });
  }

  if (dto.name && dto.name !== existing.name) {
    const duplicate = await this.prisma.generalCity.findFirst({
      where: {
        districtId: dto.districtId ?? existing.districtId,
        name: dto.name,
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

  const districtId = dto.districtId ?? existing.districtId;
  const district = await this.prisma.generalDistrict.findUnique({
    where: { id: districtId },
    select: { name: true },
  });

  if (!district) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `District with ID ${districtId} not found`,
    });
  }

  const name = dto.name ?? existing.name;
  const displayName = `${name} - ${district.name}`;

  return this.prisma.generalCity.update({
    where: { id },
    data: {
      districtId,
      name,
      active: dto.active ?? existing.active,
    },
    include: {
      district: true,
    },
  });
}


  async deleteCity(ids: string[] | string) {
     const idArray = Array.isArray(ids) ? ids : [ids];
 const existing = await this.prisma.generalCity.findMany({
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
    const result = await this.prisma.generalCity.updateMany({
    where: { id: { in: idArray } },
    data: { deleted: true },
  });
   
  }

  async citySearch(dto: SearchGeneralCityDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;
    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [cities, total] = await this.prisma.$transaction([
      this.prisma.generalCity.findMany({
        skip,
        take: limit,
        where,
        include: { district: { include: { state: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalCity.count({ where }),
    ]);

    return {
      items: cities.map(c => ({
        id: c.id,
        iplCityId: c.iplCityId,
        districtId: c.districtId,
        name: c.name,
        displayName: c.displayName,
        active: c.active,
        createdBy: c.createdBy,
        updatedBy: c.updatedBy,
        deleted: c.deleted,
        district: c.district
          ? {
              id: c.district.id,
              iplDistrictId: c.district.iplDistrictId,
              name: c.district.name,
              displayName: c.district.displayName,
              state: c.district.state
                ? {
                    id: c.district.state.id,
                    iplStateId: c.district.state.iplStateId,
                    name: c.district.state.name,
                    displayName: c.district.state.displayName,
                  }
                : null,
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}