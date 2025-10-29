import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import {
  CreateInsurerCountryDto,
  UpdateInsurerCountryDto,
} from './dto/insurer-country.dto';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerCountryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}
      
  

  onModuleInit() {}


  async createCountry(dto: CreateInsurerCountryDto) {
    try {
    const insurer =   await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }        
      );
      console.log('insurerrr', insurer);
      
      
      const country = await this.grpcValidator.verify(
        'masters',
        'GetGeneralCountry',
        { id: dto.gCountryId },
        'general country',
        { returnData: true }        
      );
      console.log('countrycountry', country);
      
      const created =  await this.prisma.insurerCountry.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gCountryId: dto.gCountryId,
          code: dto.code,
          name: dto.name,
          countryCode: dto.countryCode,
          isActive: dto.isActive ?? true,
          isDeleted: dto.isDeleted ?? false,
          createdBy: dto.createdBy ?? null,
        },
      });
       return {
      id: created.id,
      gInsurerId: created.gInsurerId,
      gCountryId: created.gCountryId,
      code: created.code,
      name: created.name,
      countryCode: created.countryCode,
      isActive: created.isActive,
      isDeleted: created.isDeleted,
      createdBy: created.createdBy,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
      gInsurerName: insurer.companyName,
      gCountryName: country.name,
    };
    } catch (err: any) {
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with this ${err.meta?.target?.join(', ')} already exists`,
        });

      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async getCountry(id: string) {
    const country = await this.prisma.insurerCountry.findUnique({
      where: { id },
    });

    if (!country) {
      throw new NotFoundException(`Country with ID ${id} not found`);
    }

    return country;
  }


  async listCountries(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = 'name',
    sortOrder: 'asc' | 'desc' = 'asc',
    searchTerm?: string,
    dropdown: boolean = false,
  ) {
    const parsedPage = page && page > 0 ? Number(page) : 0;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 0;

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerCountry',
      filters,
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
      items = await this.prisma.insurerCountry.findMany({
        where,
        orderBy,
        take,
        skip,
        select,
      });
      total = items.length;
    } else {
      [items, total] = await this.prisma.$transaction([
        this.prisma.insurerCountry.findMany({
          where,
          orderBy,
          take,
          skip,
        }),
        this.prisma.insurerCountry.count({ where }),
      ]);
    }

    const responseItems = items.map((country) => ({
      id: country.id,
      gInsurerId: country.gInsurerId,
      gCountryId: country.gCountryId,
      name: country.name,
      code: country.code,
      countryCode: country.countryCode,
      isActive: country.isActive,
      isDeleted: country.isDeleted,
      createdBy: country.createdBy,
      updatedBy: country.updatedBy,
      createdAt: country.createdAt,
      updatedAt: country.updatedAt,
      deletedAt: country.deletedAt,
    }));

    return {
      items: responseItems,
      total,
      currentPage: parsedPage,
      totalPages: parsedLimit > 0 ? Math.ceil(total / parsedLimit) : 1,
      limit: parsedLimit,
    };
  }

  async updateCountry(id: string, dto: UpdateInsurerCountryDto) {
    const existing = await this.prisma.insurerCountry.findUnique({ where: { id } });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: {
          gInsurerId: existing.gInsurerId,
          code: dto.code,
          isDeleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with code "${dto.code}" already exists`,
        });
      }
    }

    // Check duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: {
          gInsurerId: existing.gInsurerId,
          name: dto.name,
          isDeleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.insurerCountry.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        countryCode: dto.countryCode ?? existing.countryCode,
        isActive: dto.isActive ?? existing.isActive,
        updatedBy: dto.createdBy ?? existing.updatedBy,
        updatedAt: new Date(),
      },
    });
  }

  async deleteCountry(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter((id) => id && id.trim() !== '');

    if (validIds.length === 0) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No valid IDs provided for deletion',
      });
    }

    const existingCountries = await this.prisma.insurerCountry.findMany({
      where: {
        id: { in: validIds },
        isDeleted: false,
      },
    });

    const foundIds = existingCountries.map((c) => c.id);
    const notFoundIds = validIds.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Countries with IDs ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    await this.prisma.insurerCountry.updateMany({
      where: { id: { in: foundIds } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return { message: `${foundIds.length} country(s) deleted successfully` };
  }
}
