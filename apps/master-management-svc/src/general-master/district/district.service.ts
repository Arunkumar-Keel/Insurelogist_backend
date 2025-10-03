import { Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DistrictService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
    try {
      const iplDistrictId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalDistrict,
        fieldName: 'iplDistrictId',
      });

      // Create the record
      return await this.prisma.generalDistrict.create({
        data: {
          stateId: dto.stateId,
          name: dto.name,
          iplStateId: dto.iplStateId,
          displayName: dto.displayName,
          active: dto.active ?? true,
          createdBy: dto.createdBy,
          iplDistrictId,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        // Unique constraint violation
        const target = Array.isArray(error.meta?.target)
          ? (error.meta?.target as string[]).join(', ')
          : 'field';

        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `GeneralDistrict with this ${target} already exists`,
        });
      }

      if (error.code === 'P2003') {
        // Foreign key violation
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced state with ID ${dto.stateId} does not exist`,
        });
      }

      // Fallback for other errors
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }

  async listDistrictAll() {
    const districts = await this.prisma.generalDistrict.findMany({
      where: { deleted: false },
      include: { state: true },
    });

    // Don't throw error if no districts found - return empty array
    return {
      items: districts.map(d => ({
        id: d.id,
        iplDistrictId: d.iplDistrictId,
        iplStateId: d.iplStateId,
        stateId: d.stateId,
        name: d.name,
        displayName: d.displayName,
        active: d.active,
        createdBy: d.createdBy,
        updatedBy: d.updatedBy,
        deleted: d.deleted,
        state: d.state
          ? {
              id: d.state.id,
              iplStateId: d.state.iplStateId,
              name: d.state.name,
              code: d.state.code,
              displayName: d.state.displayName,
            }
          : null,
      })),
    };
  }

  async getDistrict(id: string) {
    const district = await this.prisma.generalDistrict.findUnique({
      where: { id, deleted: false },
      include: { state: true },
    });

    if (!district) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    return {
      id: district.id,
      iplDistrictId: district.iplDistrictId,
      iplStateId: district.iplStateId,
      stateId: district.stateId,
      name: district.name,
      displayName: district.displayName,
      active: district.active,
      createdBy: district.createdBy,
      updatedBy: district.updatedBy,
      deleted: district.deleted,
      state: district.state
        ? {
            id: district.state.id,
            iplStateId: district.state.iplStateId,
            name: district.state.name,
            code: district.state.code,
            displayName: district.state.displayName,
          }
        : null,
    };
  }

  async listDistrict(
    page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalDistrict.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.generalDistrict.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async updateDistrict(id: string, dto: UpdateGeneralDistrictDto) {
    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    // Check for duplicate name within the same state
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalDistrict.findFirst({
        where: {
          stateId: dto.stateId || existing.stateId,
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

    return this.prisma.generalDistrict.update({
      where: { id },
      data: {
        stateId: dto.stateId ?? existing.stateId,
        name: dto.name ?? existing.name,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }

  async deleteDistrict(id: string) {
    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalDistrict.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `District with ID ${id} deleted successfully` };
  }

  async districtSearch(dto: SearchGeneralDistrictDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { displayName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [districts, total] = await this.prisma.$transaction([
      this.prisma.generalDistrict.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
        include: { state: true },
      }),
      this.prisma.generalDistrict.count({ where }),
    ]);

    return {
      items: districts.map(d => ({
        id: d.id,
        iplDistrictId: d.iplDistrictId,
        iplStateId: d.iplStateId,
        stateId: d.stateId,
        name: d.name,
        displayName: d.displayName,
        active: d.active,
        createdBy: d.createdBy,
        updatedBy: d.updatedBy,
        deleted: d.deleted,
        state: d.state
          ? {
              id: d.state.id,
              iplStateId: d.state.iplStateId,
              name: d.state.name,
              code: d.state.code,
              displayName: d.state.displayName,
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