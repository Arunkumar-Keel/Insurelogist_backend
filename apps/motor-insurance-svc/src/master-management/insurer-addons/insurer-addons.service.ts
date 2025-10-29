import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerAddonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  // ✅ CREATE
  async CreateInsurerAddon(dto: CreateAddonsDto) {
    try {
      // --- Validate insurer ---
      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );

      // --- Validate general addon ---
      const generalAddon = await this.grpcValidator.verify(
        'masters',
        'GetGeneralAddons',
        { id: dto.gAddonId },
        'general addons',
        { returnData: true },
      );
     console.log('generalAddongeneralAddon', generalAddon);
     
      // --- Check duplicates ---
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

      // --- Create record ---
      const created = await this.prisma.insurerAddon.create({ data: dto });

      return {
        ...created,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.name || null,
      };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer addon.',
      });
    }
  }

  // ✅ GET BY ID
  async getInsurerAddon(id: string) {
    try {
      const addon = await this.prisma.insurerAddon.findUnique({ where: { id } });
      if (!addon) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Addon with ID ${id} not found.`,
        });
      }

      const [insurer, generalAddon] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: addon.gInsurerId },
          'insurer master',
          { returnData: true },
        ),
        this.grpcValidator.verify(
          'masters',
          'GetGeneralAddons',
          { id: addon.gAddonId },
          'general addons',
          { returnData: true },
        ),
      ]);

      return {
        ...addon,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.name || null,
      };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to fetch insurer addon.',
      });
    }
  }

  // ✅ UPDATE
  async updateInsurerAddon(id: string, dto: UpdateAddonsDto) {
    try {
      const existing = await this.prisma.insurerAddon.findUnique({ where: { id } });
      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Addon with ID ${id} not found.`,
        });
      }

      let insurer : any = null;
      let generalAddon : any = null;

      if (dto.gInsurerId) {
        insurer = await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: dto.gInsurerId },
          'insurer master',
          { returnData: true },
        );
      }

      if (dto.gAddonId) {
        generalAddon = await this.grpcValidator.verify(
          'masters',
          'GetGeneralAddons',
          { id: dto.gAddonId },
          'general addons',
          { returnData: true },
        );
      }

      // --- Prevent duplicate name/code ---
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

      const updated = await this.prisma.insurerAddon.update({
        where: { id },
        data: { ...dto, updatedAt: new Date() },
      });

      return {
        ...updated,
        gInsurerName: insurer?.companyName || null,
        gAddonName: generalAddon?.name || null,
      };
    } catch (error) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to update insurer addon.',
      });
    }
  }

  // ✅ LIST
  async listInsurerAddons(payload: {
    page?: number;
    limit?: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    isDeleted?: boolean;
    gInsurerId?: string;
    gAddonId?: string;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      isActive,
      isDeleted = false,
      gInsurerId,
      gAddonId,
      dropdown = false,
      createdBy,
      updatedBy,
    } = payload;

    const skip = (page - 1) * limit;

    const where: any = { isDeleted };
    if (isActive !== undefined) where.isActive = isActive;
    if (gInsurerId) where.gInsurerId = gInsurerId;
    if (gAddonId) where.gAddonId = gAddonId;
    if (createdBy) where.createdBy = createdBy;
    if (updatedBy) where.updatedBy = updatedBy;

    if (searchTerm) {
      where.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { code: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = ['name', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const selectFields = dropdown
      ? {
          id: true,
          gInsurerId: true,
          gAddonId: true,
          name: true,
          code: true,
          isActive: true,
        }
      : {
          id: true,
          gInsurerId: true,
          gAddonId: true,
          name: true,
          code: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerAddon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.prisma.insurerAddon.count({ where }),
    ]);

    // --- Enrich response with gRPC data ---
    const enriched = await Promise.all(
      items.map(async (item) => {
        try {
          const [insurer, addon] = await Promise.all([
            this.grpcValidator.verify(
              'masters',
              'GetInsurer',
              { id: item.gInsurerId },
              'insurer master',
              { returnData: true },
            ),
            this.grpcValidator.verify(
              'masters',
              'GetGeneralAddons',
              { id: item.gAddonId },
              'general addons',
              { returnData: true },
            ),
          ]);

          return {
            ...item,
            gInsurerName: insurer?.companyName || null,
            gAddonName: addon?.name || null,
          };
        } catch {
          return { ...item, gInsurerName: null, gAddonName: null };
        }
      }),
    );

    return {
      items: enriched,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    };
  }

  // ✅ DELETE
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

    return { deletedCount: foundIds.length };
  }
}
