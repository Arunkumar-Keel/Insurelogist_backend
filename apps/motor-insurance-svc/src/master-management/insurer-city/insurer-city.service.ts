import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerCityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) { }


    private async enrichInsurerCityWithNames(city: any) {
      console.log('citycitycitycitycitycity', city);
      
    try {
      const [insurer, generalCity] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: city.gInsurerId },
          'insurer master',
          { returnData: true }
        ).catch(() => null),
        this.grpcValidator.verify(
          'masters',
          'GetGeneralCity',
          { id: city.gCityId },
          'general city',
          { returnData: true }
        ).catch(() => null),
      ]);

      return {
        ...city,
        gInsurerName: insurer?.companyName || null,
        gCityName: generalCity?.name  || null,
      };
    } catch (error) {
      console.error('Error enriching district data:', error);
      return {
        ...city,
        gInsurerName: null,
        gCityName: null,
      };
    }
  }

  async createCity(dto: CreateInsurerCityDto) {
    try {
      const GInsurerExists = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
      console.log('insurerrr', GInsurerExists);

      const gCityExists = await this.grpcValidator.verify(
        'masters',
        'GetGeneralCity',
        { id: dto.gCityId },
        'general city',
        { returnData: true }
      );
      console.log('gCityExists', gCityExists);

      const isInsurerDistrictIdExists = await this.prisma.insurerDistrict.findUnique({
        where: {
          id: dto.iDistrictId,
          isDeleted: false,
        },
      });

      if (!isInsurerDistrictIdExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `insurer district do not exists`,
        });
      }

      const created = await this.prisma.insurerCity.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gCityId: dto.gCityId,
          code: dto.code,
          name: dto.name,
          iDistrictId: dto.iDistrictId,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy,
        },
      });

      return {
        ...created,
        gInsurerName : GInsurerExists?.companyName || null,
        gCityName : gCityExists?.name || null
        
      };
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'City with this code or name already exists',
        });
      }

      if (error.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced entity not found: ${error.meta?.field_name || 'unknown field'}`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }

  async getCity(id: string) {
    const city = await this.prisma.insurerCity.findUnique({
      where: { id },
      include: {
        district: {
          include: {
            state: {
              include: {
                country: true,
              },
            },
          },
        },
      },
    });

    if (!city || city.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    return await this.enrichInsurerCityWithNames(city);
  }

  async listCity(
    page = 1,
    limit = 10,
    filters: {
      gInsurerId?: string;
      iDistrictId?: string;
      active?: boolean;
    } = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false,
  ) {
    const skip = (page - 1) * limit;

    const where: any = {
      isDeleted: false,
      ...(filters.gInsurerId && { gInsurerId: filters.gInsurerId }),
      ...(filters.iDistrictId && { iDistrictId: filters.iDistrictId }),
      ...(filters.active !== undefined && { isActive: filters.active }),
    };

    if (searchTerm) {
      where.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { code: { contains: searchTerm, mode: 'insensitive' } },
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
              country: { select: { id: true, name: true } },
            },
          },
        },
      },
    };

    if (dropdown) {
      const items = await this.prisma.insurerCity.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        include,
      });
         const enrichedItems = await Promise.all(
      items.map(item => this.enrichInsurerCityWithNames(item))
    );
      return {
        items: enrichedItems,
        totalItems: items.length,
        currentPage: 1,
        totalPages: 1,
      };
    }

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerCity.findMany({
        skip,
        take: limit,
        where,
        orderBy: { [sortBy]: sortOrder },
        include,
      }),
      this.prisma.insurerCity.count({ where }),
    ]);

    return {
      items,
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
    };
  }

  async updateCity(id: string, dto: UpdateInsurerCityDto) {
    const existing = await this.prisma.insurerCity.findUnique({ where: { id } });
    if (!existing || existing.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCity.findFirst({
        where: {
          name: dto.name,
          iDistrictId: dto.iDistrictId ?? existing.iDistrictId,
          gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
          isDeleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `City "${dto.name}" already exists in this district`,
        });
      }
    }

    const updated = await this.prisma.insurerCity.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: 'user001',
      },
    });

    return await this.enrichInsurerCityWithNames(updated);
  }

  async deleteCity(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerCity.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map(c => c.id);
    const notFound = idArray.filter(id => !foundIds.includes(id));

    if (notFound.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City IDs not found or already deleted: ${notFound.join(', ')}`,
      });
    }

    await this.prisma.insurerCity.updateMany({
      where: { id: { in: idArray } },
      data: { isDeleted: true },
    });
  }
}
