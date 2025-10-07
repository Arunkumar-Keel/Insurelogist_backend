import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';

@Injectable()
export class InsurerCityService {
    constructor(private readonly prisma: PrismaService) {}
  

 // Create a new city
 async createCity(dto: CreateInsurerCityDto) {
  try { 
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
  async listCity(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerCity.findMany({
        skip,
        take: limit,
        where: { deleted: false },
        include: { district: true },
      }),
      this.prisma.insurerCity.count({ where: { deleted: false } }),
    ]);

    return {
      items,
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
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
  async deleteCity(id: string) {
    const existing = await this.prisma.insurerCity.findUnique({ where: { id } });
    if (!existing || existing.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    await this.prisma.insurerCity.update({
      where: { id },
      data: { deleted: true, active: false },
    });

    return { message: `City with ID ${id} deleted successfully` };
  }
}
