import {  Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
@Injectable()
export class InsurerStateService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService, 
  ) {}

  onModuleInit() {
  } 
  // Create new state
  async createState(dto: CreateInsurerStateDto) {
    // Reuse validation from shared service
    await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
    await this.insurerValidationService.verifyState(dto.iplStateId);
 const countryExists = await this.prisma.insurerCountry.findUnique({
    where: { id: dto.countryId },
  });

  if (!countryExists) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Country with ID ${dto.countryId} does not exist`,
    });
  }
    const existingState = await this.prisma.insurerState.findFirst({
      where: {
        deleted: false,
        OR: [{ name: dto.name }, { code: dto.code }],
      },
    });

    if (existingState) {
      const field = existingState.name === dto.name ? 'name' : 'code';
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `State with ${field} "${dto[field]}" already exists`,
      });
    }

    return await this.prisma.insurerState.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplStateId: dto.iplStateId,
        insurerCountryId: dto.insurerCountryId,
        countryId: dto.countryId,
        insurerStateId: dto.insurerStateId,
        name: dto.name,
        code: dto.code,
        active: dto.active ?? true,
      },
      include: { country: true },
    });
  }

 
 

 async getState(id: string) {
   const state = await this.prisma.insurerState.findUnique({
     where: { id },
     include: {
       country: true, 
     },
   });
   if (!state) throw new NotFoundException(`State with ID ${id} not found`);
   return state;
 }

 // List states with pagination
async listStates(
  page: number = 1,
  limit: number = 10,
  countryId?: string,
  filters: Record<string, any> = {},
  sortBy: string = "name",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

  const allFilters = {
    ...filters,
    countryId, 
  };

  // Use buildQueryOptions function
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'insurerState', 
    filters: allFilters,
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: parsedLimit,
    dropdown,
  });

  let items: any[];
  let total: number;

  if (dropdown) {
    // For dropdown mode - get items with country association
    items = await this.prisma.insurerState.findMany({
      where,
      orderBy,
      take,
      skip,
      include: {  // Use include instead of select to get country association
        country: {
          select: {
            id: true,
            name: true,
          }
        }
      },
    });
    total = items.length;
  } else {
    // For paginated mode
    [items, total] = await this.prisma.$transaction([
      this.prisma.insurerState.findMany({
        where,
        orderBy,
        take,
        skip,
        include: {
          country: true,
        },
      }),
      this.prisma.insurerState.count({ where }),
    ]);
  }

  // Transform response for both modes
  const responseItems = items.map((state) => {
    if (dropdown) {
      // For dropdown - return simplified response with country info
      return {
        id: state.id,
        name: state.name,
        code: state.code,
        countryId: state.countryId,
        country: state.country ? {
          id: state.country.id,
          name: state.country.name,
          displayName: state.country.displayName,
        } : null,
      };
    } else {
      // For non-dropdown - return full response
      return {
        id: state.id,
        name: state.name,
        code: state.code,
        insurerCountryId: state.insurerCountryId,
        countryId: state.countryId,
        iplStateId: state.iplStateId,
        insurerStateId: state.insurerStateId,
        iplInsurerId: state.iplInsurerId,
        active: state.active,
        deleted: state.deleted,
        createdBy: state.createdBy,
        updatedBy: state.updatedBy,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
        country: state.country ? {
          id: state.country.id,
          name: state.country.name,
          displayName: state.country.displayName,
          iplCountryId: state.country.iplCountryId,
        } : null,
      };
    }
  });

  return {
    items: responseItems,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}

 // Update state
 async updateState(id: string, dto: UpdateInsurerStateDto) {
   const existing = await this.prisma.insurerState.findUnique({ 
     where: { id, deleted: false } 
   });
   if (!existing) {
     throw new RpcException({
       code: status.NOT_FOUND,
       message: `State with ID ${id} not found`,
     });
   }

   // Check for duplicates within the same insurer country
   if (dto.name || dto.code) {
     const duplicate = await this.prisma.insurerState.findFirst({
       where: {
         insurerCountryId: dto.insurerCountryId || existing.insurerCountryId,
         deleted: false,
         NOT: { id },
         OR: [
           ...(dto.name ? [{ name: dto.name }] : []),
           ...(dto.code ? [{ code: dto.code }] : []),
         ],
       },
     });

     if (duplicate) {
       const field = dto.name && duplicate.name === dto.name ? 'name' : 'code';
       throw new RpcException({
         code: status.ALREADY_EXISTS,
         message: `State with ${field} "${dto[field]}" already exists in this country`,
       });
     }
   }

   return this.prisma.insurerState.update({
     where: { id },
     data: {
       ...(dto.iplStateId && { iplStateId: dto.iplStateId }),
       ...(dto.insurerCountryId && { insurerCountryId: dto.insurerCountryId }),
       ...(dto.countryId && { countryId: dto.countryId }),
       ...(dto.insurerStateId && { insurerStateId: dto.insurerStateId }),
       ...(dto.name && { name: dto.name }),
       ...(dto.code && { code: dto.code }),
       ...(dto.active !== undefined && { active: dto.active }),
       ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
     },
     include: {
       country: true,
     },
   });
 }

 // Soft delete state
 async deleteState(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

  const existing = await this.prisma.insurerState.findMany({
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
      message: `Insurer States with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

   await this.prisma.insurerState.updateMany({
    where: { id: { in: idArray } },
    data: { deleted: true },
  });

}

 // Get states by country
 async getStatesByCountry(insurerCountryId: string, page = 1, limit = 10) {
   return this.listStates(page, limit, insurerCountryId);
 }
}