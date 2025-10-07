import { Injectable } from '@nestjs/common';
import { CreateGeneralCountryDto, SearchGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';

@Injectable()
export class CountryService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

 async createGeneralCountry(dto: CreateGeneralCountryDto) {
  try {
    // Use the shared IPL ID generator instead of manual ID generation
    const iplCountryId = await generateIplId({
      prefixSource: dto.code || dto.name,
      model: this.prisma.generalCountry,
      fieldName: 'iplCountryId',
    });

    // Auto-generate displayName = "Name (Code)" if code exists, else just Name
    const displayName = dto.code 
      ? `${dto.name}- ${dto.code}`
      : dto.name;

    return await this.prisma.generalCountry.create({
      data: {
        iplCountryId,
        name: dto.name,
        code: dto.code,
        displayName
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      // Unique constraint error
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

  async listCountryAll() {
    const countries = await this.prisma.generalCountry.findMany({
      where: { deleted: false },
    });

    // Don't throw error if no countries found - return empty array
    return { items: countries };
  }

  async getCountry(id: string) {
    const country = await this.prisma.generalCountry.findUnique({
      where: { id, deleted: false },
    });
    
    if (!country) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }
    
    return country;
  }

  async listCountry(
   page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalCountry.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.generalCountry.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }
  async updateCountry(id: string, dto: UpdateGeneralCountryDto) {
  try {
    const existing = await this.prisma.generalCountry.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    // Check for duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.generalCountry.findFirst({
        where: {
          code: dto.code,
          deleted: false,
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

    // Check for duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalCountry.findFirst({
        where: {
          name: dto.name,
          deleted: false,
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

    // determine final name and code
    const finalName = dto.name ?? existing.name;
    const finalCode = dto.code ?? existing.code;

    // always regenerate displayName
    const displayName = finalCode ? `${finalName} - ${finalCode}` : finalName;

    return await this.prisma.generalCountry.update({
      where: { id },
      data: {
        name: finalName,
        code: finalCode,
        displayName,   
        active: dto.active ?? existing.active,
      },
    });
  } catch (err: any) {
    if (err instanceof RpcException) throw err;

    throw new RpcException({
      code: status.INTERNAL,
      message: err.message || 'Internal server error',
    });
  }
}


  async deleteCountry(id: string) {
    const existing = await this.prisma.generalCountry.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Country with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalCountry.update({
      where: { id },
      data: { deleted: true },
    });

    return { message: `Country with ID ${id} deleted successfully` };
  }

  async countrySearch(dto: SearchGeneralCountryDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();

      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { displayName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCountry.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalCountry.count({ where }),
    ]);

    return { 
      items, 
      total, 
      page, 
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }
}