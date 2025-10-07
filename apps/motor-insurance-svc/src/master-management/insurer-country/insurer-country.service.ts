import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';

@Injectable()
export class InsurerCountryService {
  constructor(private readonly prisma: PrismaService) {}

  // Create new country
 async createCountry(dto: CreateInsurerCountryDto) {
  try {
    // Generate new iplInsurerId
    const iplInsurerId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.insurerCountry,
      fieldName: 'iplInsurerId',
    });

    return await this.prisma.insurerCountry.create({
      data: {
        iplInsurerId,
        iplCountryId: dto.iplCountryId,
        insurerCountryId: dto.insurerCountryId,
        name: dto.name,
        code: dto.code,
        active: dto.active ?? true,
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      // Unique constraint violation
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
        if (!country) throw new NotFoundException(`Country Value with ID ${id} not found`);
        return country;
      }
  // List countries with pagination
  async listCountries(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerCountry.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerCountry.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  // Update country
  async updateCountry(id: string, dto: UpdateInsurerCountryDto) {
    const existing = await this.prisma.insurerCountry.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    // Check duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: { code: dto.code, deleted: false, NOT: { id } },
      });
      if (duplicate)
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with code "${dto.code}" already exists`,
        });
    }

    // Check duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCountry.findFirst({
        where: { name: dto.name, deleted: false, NOT: { id } },
      });
      if (duplicate)
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with name "${dto.name}" already exists`,
        });
    }

    return this.prisma.insurerCountry.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        active: dto.active ?? existing.active,
      },
    });
  }

  // Soft delete country
  async deleteCountry(id: string) {
    const existing = await this.prisma.insurerCountry.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Country with ID ${id} not found`);

    await this.prisma.insurerCountry.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `Country with ID ${id} deleted successfully` };
  }
}
