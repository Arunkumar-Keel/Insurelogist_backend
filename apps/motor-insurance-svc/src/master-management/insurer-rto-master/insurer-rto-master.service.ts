import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Injectable()
export class InsurerRtoMasterService {
  constructor(private readonly prisma: PrismaService) {}

  // Create RTO
 async createRto(dto: CreateInsurerRtoDto) {
  try {
    // Check duplicate by rtoCode in the same city
    const existing = await this.prisma.insurerRto.findFirst({
      where: {
        cityId: dto.cityId,
        rtoCode: dto.rtoCode,
        deleted: false,
      },
    });

    if (existing) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `RTO with code "${dto.rtoCode}" already exists in this city`,
      });
    }

    // Create RTO
    return await this.prisma.insurerRto.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplRtoId: dto.iplRtoId,
        insurerRtoId: dto.insurerRtoId,
        rtoCode: dto.rtoCode,
        rtoName: dto.rtoName,
        rtoRegionId: dto.rtoRegionId,
        insurerZoneId: dto.insurerZoneId,
        insurerRtoRegionId: dto.insurerRtoRegionId,
        rtoZoneId: dto.rtoZoneId,
        insurerCityId: dto.insurerCityId,
        cityId: dto.cityId,
        insurerDistrictId: dto.insurerDistrictId,
        districtId: dto.districtId,
        insurerStateId: dto.insurerStateId,
        stateId: dto.stateId,
      },
     
    });
  } catch (err: any) {
    // Already a RpcException
    if (err instanceof RpcException) throw err;

    // Prisma unique constraint violation
    if (err.code === 'P2002') {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `RTO with this ${err.meta?.target?.join(', ')} already exists`,
      });
    }

    // Prisma foreign key constraint violation
    if (err.code === 'P2003') {
      const fkField = err.meta?.field_name || 'unknown field';
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: `Invalid reference for "${fkField}". Ensure the related record exists.`,
      });
    }

    // Fallback internal error
    throw new RpcException({
      code: status.INTERNAL,
      message: err.message || 'Internal server error',
    });
  }
}


  // Get RTO by ID
  async getRto(id: string) {
    const rto = await this.prisma.insurerRto.findUnique({
      where: { id },
      include: {
        city: true,
        district: true,
        state: true,
        rtoRegion: true,
        rtoZone: true,
      },
    });

    if (!rto) throw new NotFoundException(`RTO with ID ${id} not found`);
    return rto;
  }

  // List RTOs with pagination
  async listRto(page = 1, limit = 10, cityId?: string, districtId?: string) {
    const skip = (page - 1) * limit;

    const whereClause: any = { deleted: false };
    if (cityId) whereClause.cityId = cityId;
    if (districtId) whereClause.districtId = districtId;

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerRto.findMany({
        skip,
        take: limit,
        where: whereClause,
        include: {
          city: true,
          district: true,
          state: true,
          rtoRegion: true,
          rtoZone: true,
        },
        orderBy: { rtoName: 'asc' },
      }),
      this.prisma.insurerRto.count({ where: whereClause }),
    ]);

    return { items, totalItems };
  }

  // Update RTO
  async updateRto(id: string, dto: UpdateInsurerRtoDto) {
    const existing = await this.prisma.insurerRto.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `RTO with ID ${id} not found`,
      });
    }

    // Check duplicate if rtoCode is changed
    if (dto.rtoCode && dto.rtoCode !== existing.rtoCode) {
      const duplicate = await this.prisma.insurerRto.findFirst({
        where: {
          cityId: dto.cityId || existing.cityId,
          rtoCode: dto.rtoCode,
          deleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `RTO with code "${dto.rtoCode}" already exists in this city`,
        });
      }
    }

    return this.prisma.insurerRto.update({
      where: { id },
      data: {
        ...(dto.iplRtoId && { iplRtoId: dto.iplRtoId }),
        ...(dto.insurerRtoId && { insurerRtoId: dto.insurerRtoId }),
        ...(dto.rtoCode && { rtoCode: dto.rtoCode }),
        ...(dto.rtoName && { rtoName: dto.rtoName }),
        ...(dto.rtoRegionId && { rtoRegionId: dto.rtoRegionId }),
        ...(dto.rtoZoneId && { rtoZoneId: dto.rtoZoneId }),
        ...(dto.cityId && { cityId: dto.cityId }),
        ...(dto.districtId && { districtId: dto.districtId }),
        ...(dto.stateId && { stateId: dto.stateId }),
        ...(dto.insurerCityId && { insurerCityId: dto.insurerCityId }),
        ...(dto.insurerDistrictId && { insurerDistrictId: dto.insurerDistrictId }),
        ...(dto.insurerStateId && { insurerStateId: dto.insurerStateId }),
        ...(dto.insurerZoneId && { insurerZoneId: dto.insurerZoneId }),
      },
      include: {
        city: true,
        district: true,
        state: true,
        rtoRegion: true,
        rtoZone: true,
      },
    });
  }

  // Soft delete RTO
  async deleteRto(id: string) {
    const existing = await this.prisma.insurerRto.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`RTO with ID ${id} not found`);

    await this.prisma.insurerRto.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `RTO with ID ${id} deleted successfully` };
  }
}
