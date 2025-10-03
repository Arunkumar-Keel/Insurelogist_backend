import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';

@Injectable()
export class InsurerDistrictService {
  constructor(private readonly prisma: PrismaService) {}

  // Create new district
  async createDistrict(dto: CreateInsurerDistrictDto) {
    try {
      // Check for duplicates within the same insurer state
      const existingDistrict = await this.prisma.insurerDistrict.findFirst({
        where: {
          insurerStateId: dto.insurerStateId,
          deleted: false,
          name: dto.name,
        },
      });

      if (existingDistrict) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with name "${dto.name}" already exists in this state`,
        });
      }

      // Generate new iplInsurerId
      const iplInsurerId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.insurerDistrict,
        fieldName: 'iplInsurerId',
      });

      return await this.prisma.insurerDistrict.create({
        data: {
          iplInsurerId,
          iplDistrictId: dto.iplDistrictId,
          insurerStateId: dto.insurerStateId,
          stateId: dto.stateId,
          insurerDistrictId: dto.insurerDistrictId,
          name: dto.name,
          active: dto.active ?? true,
          deleted: false,
        },
        include: {
          state: true,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) {
        throw err;
      }
      
      if (err.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async getDistrict(id: string) {
    const district = await this.prisma.insurerDistrict.findUnique({
      where: { id },
      include: {
        state: true,
      },
    });
    if (!district) throw new NotFoundException(`District with ID ${id} not found`);
    return district;
  }

  // List districts with pagination
  async listDistrict(page = 1, limit = 10, stateId?: string, insurerStateId?: string) {
    const skip = (page - 1) * limit;

    const whereClause: any = { deleted: false };
    
    // Filter by state if provided
    if (stateId) {
      whereClause.stateId = stateId;
    }
    
    // Filter by insurer state if provided
    if (insurerStateId) {
      whereClause.insurerStateId = insurerStateId;
    }

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerDistrict.findMany({
        skip,
        take: limit,
        where: whereClause,
        include: {
          state: true,
        },
        orderBy: {
          name: 'asc',
        },
      }),
      this.prisma.insurerDistrict.count({ where: whereClause }),
    ]);

    return { items, totalItems };
  }

  // Update district
  async updateDistrict(id: string, dto: UpdateInsurerDistrictDto) {
    const existing = await this.prisma.insurerDistrict.findUnique({ 
      where: { id, deleted: false } 
    });
    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    // Check for duplicates if name is being updated
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerDistrict.findFirst({
        where: {
          insurerStateId: dto.insurerStateId || existing.insurerStateId,
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with name "${dto.name}" already exists in this state`,
        });
      }
    }

    return this.prisma.insurerDistrict.update({
      where: { id },
      data: {
        ...(dto.iplDistrictId && { iplDistrictId: dto.iplDistrictId }),
        ...(dto.insurerStateId && { insurerStateId: dto.insurerStateId }),
        ...(dto.stateId && { stateId: dto.stateId }),
        ...(dto.insurerDistrictId && { insurerDistrictId: dto.insurerDistrictId }),
        ...(dto.name && { name: dto.name }),
        ...(dto.active !== undefined && { active: dto.active }),
      },
      include: {
        state: true,
      },
    });
  }

  // Soft delete district
  async deleteDistrict(id: string) {
    const existing = await this.prisma.insurerDistrict.findUnique({ 
      where: { id, deleted: false } 
    });
    if (!existing) {
      throw new NotFoundException(`District with ID ${id} not found`);
    }

    await this.prisma.insurerDistrict.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `District with ID ${id} deleted successfully` };
  }

 
}