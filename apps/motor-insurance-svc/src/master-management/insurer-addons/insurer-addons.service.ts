import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';
import { InsurerValidationService } from '@app/shared/validation';

@Injectable()
export class InsurerAddonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService,
  ) {}

  async CreateInsurerAddon(dto: CreateAddonsDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.gInsurerId);
      await this.insurerValidationService.verifyAddon(dto.gAddonId);

      const existing = await this.prisma.insurerAddon.findFirst({
        where: {
          isDeleted: false,
          OR: [{ name: dto.name }, { code: dto.code }],
        },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Addon with the same name or code already exists.',
        });
      }

      return await this.prisma.insurerAddon.create({ data: dto });
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer addon.',
      });
    }
  }

  async getInsurerAddons(id: string) {
    try {
      const addon = await this.prisma.insurerAddon.findUnique({ where: { id } });
      if (!addon) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Addon with ID ${id} not found.`,
        });
      }

      const [insurerDetails, addonDetails] = await Promise.all([
        this.insurerValidationService.verifyInsurer(addon.gInsurerId),
        this.insurerValidationService.verifyAddon(addon.gAddonId),
      ]);

      return { ...addon, insurerDetails, addonDetails };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to fetch insurer addon details.',
      });
    }
  }

  async updateInsurerAddons(id: string, dto: UpdateAddonsDto) {
    try {
      const existing = await this.prisma.insurerAddon.findUnique({ where: { id } });
      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Addon with ID ${id} not found.`,
        });
      }

      if (dto.gInsurerId) await this.insurerValidationService.verifyInsurer(dto.gInsurerId);
      if (dto.gAddonId) await this.insurerValidationService.verifyAddon(dto.gAddonId);

      if (dto.name || dto.code) {
        const duplicate = await this.prisma.insurerAddon.findFirst({
          where: {
            isDeleted: false,
            id: { not: id },
            OR: [
              ...(dto.name ? [{ name: dto.name }] : []),
              ...(dto.code ? [{ code: dto.code }] : []),
            ],
          },
        });

        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: 'Addon with the same name or code already exists.',
          });
        }
      }

      return await this.prisma.insurerAddon.update({
        where: { id },
        data: { ...dto, updatedAt: new Date() },
      });
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to update insurer addon.',
      });
    }
  }

  async listInsurerAddons({
    page = 1,
    limit = 10,
    searchTerm,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    active,
    deleted = false,
    gInsurerId,
    gAddonId,
  }: {
    page?: number;
    limit?: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
    gInsurerId?: string;
    gAddonId?: string;
  }) {
    const skip = (page - 1) * limit;
    const where: any = {
      deleted,
      ...(active !== undefined && { active }),
      ...(gInsurerId && { gInsurerId }),
      ...(gAddonId && { gAddonId }),
      ...(searchTerm && {
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { code: { contains: searchTerm, mode: 'insensitive' } },
        ],
      }),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerAddon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.insurerAddon.count({ where }),
    ]);

    const enhancedItems = await Promise.all(
      items.map(async (item) => {
        try {
          const [insurerDetails, addonDetails] = await Promise.all([
            this.insurerValidationService.verifyInsurer(item.gInsurerId),
            this.insurerValidationService.verifyAddon(item.gAddonId),
          ]);
          return { ...item, insurerDetails, addonDetails };
        } catch {
          return { ...item, insurerDetails: null, addonDetails: null };
        }
      }),
    );

    return {
      items: enhancedItems,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    };
  }

  async deleteInsurerAddons(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerAddon.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((a) => a.id);
    const notFound = idArray.filter((id) => !foundIds.includes(id));

    if (notFound.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Addon(s) with ID(s) ${notFound.join(', ')} not found or already deleted.`,
      });
    }

    await this.prisma.insurerAddon.updateMany({
      where: { id: { in: foundIds } },
      data: { isDeleted: true },
    });
  }
}
