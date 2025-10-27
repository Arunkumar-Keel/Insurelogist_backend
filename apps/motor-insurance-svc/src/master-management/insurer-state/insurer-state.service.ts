import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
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

  async createState(dto: CreateInsurerStateDto) {
    await this.insurerValidationService.verifyInsurer(dto.gInsurerId);
    await this.insurerValidationService.verifyState(dto.gStateId);

    const countryExists = await this.prisma.insurerCountry.findUnique({
      where: { id: dto.iCountryId },
    });

    if (!countryExists) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${dto.iCountryId} does not exist`,
      });
    }

    const existingState = await this.prisma.insurerState.findFirst({
      where: {
        isDeleted: false,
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
        gInsurerId: dto.gInsurerId,
        gStateId: dto.gStateId,
        iCountryId: dto.iCountryId,
        name: dto.name,
        code: dto.code,
        stateCode: dto.stateCode,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy,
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

  async listStates(
    page: number = 1,
    limit: number = 10,
    iCountryId?: string,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    const parsedPage = page && page > 0 ? Number(page) : 1;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

    const allFilters = {
      ...filters,
      iCountryId, 
    };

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
      items = await this.prisma.insurerState.findMany({
        where,
        orderBy,
        take,
        skip,
        include: {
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

    const responseItems = items.map((state) => {
      if (dropdown) {
        return {
          id: state.id,
          name: state.name,
          code: state.code,
          iCountryId: state.iCountryId,
          country: state.country ? {
            id: state.country.id,
            name: state.country.name,
          } : null,
        };
      } else {
        return {
          id: state.id,
          gInsurerId: state.gInsurerId,
          gStateId: state.gStateId,
          iCountryId: state.iCountryId,
          code: state.code,
          name: state.name,
          stateCode: state.stateCode,
          isActive: state.isActive,
          isDeleted: state.isDeleted,
          createdBy: state.createdBy,
          updatedBy: state.updatedBy,
          deletedBy: state.deletedBy,
          createdAt: state.createdAt,
          updatedAt: state.updatedAt,
          deletedAt: state.deletedAt,
          country: state.country ? {
            id: state.country.id,
            name: state.country.name,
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

  async updateState(id: string, dto: UpdateInsurerStateDto) {
    const existing = await this.prisma.insurerState.findUnique({ 
      where: { id, isDeleted: false } 
    });
    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `State with ID ${id} not found`,
      });
    }

    if (dto.name || dto.code) {
      const duplicate = await this.prisma.insurerState.findFirst({
        where: {
          iCountryId: dto.iCountryId || existing.iCountryId,
          isDeleted: false,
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
        ...(dto.gInsurerId && { gInsurerId: dto.gInsurerId }),
        ...(dto.gStateId && { gStateId: dto.gStateId }),
        ...(dto.iCountryId && { iCountryId: dto.iCountryId }),
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code }),
        ...(dto.stateCode && { stateCode: dto.stateCode }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
      },
      include: {
        country: true,
      },
    });
  }

  async deleteState(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerState.findMany({
      where: { 
        id: { in: idArray },
        isDeleted: false,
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
      data: { isDeleted: true },
    });
  }

  // Get states by country
  async getStatesByCountry(iCountryId: string, page = 1, limit = 10) {
    return this.listStates(page, limit, iCountryId);
  }
}