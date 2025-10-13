import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { InsurerValidationService } from '@app/shared/validation';

@Injectable()
export class InsurerAddonsService {
  constructor(
    private readonly prisma: PrismaService,
   private readonly insurerValidationService: InsurerValidationService,
    
  ) { }
 async CreateInsurerAddon(dto: CreateAddonsDto) {
  try {
    await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
    await this.insurerValidationService.verifyAddon(dto.iplAddonId);

    const { iplInsurerId, iplAddonId, name, insAddonId, active = true } = dto;

    // Check for duplicates based on name or iplAddonId
    const existing = await this.prisma.insurerAddon.findFirst({
      where: {
        deleted: false,
        OR: [
          { name },
          { iplAddonId }
        ],
      },
    });

    if (existing) {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `Addon with the same name or ID already exists.`,
      });
    }

    const addon = await this.prisma.insurerAddon.create({
      data: {
        iplInsurerId,
        iplAddonId,
        name,
        insAddonId,
        active,
      },
    });

    return addon;
  } catch (error) {
    console.error('Error creating insurer addon:', error);
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to create insurer addon.',
    });
  }
}


  /**
   * Get Insurer Addon by ID
   */
 
async getInsurerAddons(id: string) {
  try {
    const addon = await this.prisma.insurerAddon.findUnique({
      where: { id },
    });

    if (!addon) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Addon with ID ${id} not found`,
      });
    }

    const [insurerDetails, addonDetails] = await Promise.all([
      this.insurerValidationService.verifyInsurer(addon.iplInsurerId),
      this.insurerValidationService.verifyAddon(addon.iplAddonId),
    ]);
    return {
      id: addon.id,
      name: addon.name,
      insAddonId: addon.insAddonId,
      active: addon.active,
      iplInsurerId: addon.iplInsurerId,
      iplAddonId: addon.iplAddonId,
      createdAt: addon.createdAt,
      updatedAt: addon.updatedAt,
      insurerDetails,
      addonDetails,
    };
  } catch (error) {
    console.error('Error fetching insurer addon:', error);

    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to fetch insurer addon details.',
    });
  }
}


 
  /**
   * Update Insurer Addon
   */
 async updateInsurerAddons(id: string, dto: UpdateAddonsDto) {
  try {
    const existing = await this.prisma.insurerAddon.findUnique({ 
      where: { id } 
    });
    
    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND, 
        message: `Addon with ID ${id} not found`,
      });
    }

    if (dto.iplInsurerId) {
      await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
    }

    if (dto.iplAddonId) {
      await this.insurerValidationService.verifyAddon(dto.iplAddonId);
    }

    if (dto.name || dto.iplAddonId) {
      const duplicate = await this.prisma.insurerAddon.findFirst({
        where: {
          deleted: false,
          id: { not: id }, 
          OR: [
            ...(dto.name ? [{ name: dto.name }] : []),
            ...(dto.iplAddonId ? [{ iplAddonId: dto.iplAddonId }] : [])
          ],
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Addon with the same name or ID already exists.`,
        });
      }
    }

    const updated = await this.prisma.insurerAddon.update({
      where: { id },
      data: {
        ...dto,
        updatedAt: new Date(),
      },
    });

    return updated;
  } catch (error) {
    console.error('Error updating insurer addon:', error);
    
    if (error instanceof RpcException) {
      throw error;
    }
    
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || 'Failed to update insurer addon.',
    });
  }
}


async listInsurerAddons(pagination: {
    page?: number;
    limit?: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
    iplInsurerId?: string;
    iplAddonId?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      active,
      deleted = false,
      iplInsurerId,
      iplAddonId,
    } = pagination;

    const skip = (page - 1) * limit;

    const where: any = {
      deleted,
      ...(active !== undefined && { active }),
      ...(iplInsurerId && { iplInsurerId }),
      ...(iplAddonId && { iplAddonId }),
      ...(searchTerm && {
        OR: [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { insAddonId: { contains: searchTerm, mode: 'insensitive' } },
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

    // Enhanced: Fetch insurer and addon details for each item
    const enhancedItems = await Promise.all(
      items.map(async (item) => {
        try {
          const [insurerDetails, addonDetails] = await Promise.all([
            this.insurerValidationService.verifyInsurer(item.iplInsurerId),
            this.insurerValidationService.verifyAddon(item.iplAddonId),
          ]);

          return {
            id: item.id,
            name: item.name,
            insAddonId: item.insAddonId,
            active: item.active,
            iplInsurerId: item.iplInsurerId,
            iplAddonId: item.iplAddonId,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            insurerDetails,
            addonDetails,
          };
        } catch (error) {
          console.error(`Error fetching details for addon ${item.id}:`, error);
          // Return basic item without details if there's an error
          return {
            id: item.id,
            name: item.name,
            insAddonId: item.insAddonId,
            active: item.active,
            iplInsurerId: item.iplInsurerId,
            iplAddonId: item.iplAddonId,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            insurerDetails: null,
            addonDetails: null,
          };
        }
      })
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
    where: { 
      id: { in: idArray },
      deleted: false, 
    },
  });

  const foundIds = existing.map(addon => addon.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Addon with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

   await this.prisma.$transaction(async (tx) => {
     await tx.insurerAddon.updateMany({
      where: { id: { in: foundIds } },
      data: { deleted: true },
    });

  });

  
}
}









