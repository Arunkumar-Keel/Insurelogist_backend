import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateFormOverlayDto, UpdateFormOverlayDto } from '../dtos/form-overlay.dto';
import { FormOverlay } from '../interface/form-overlay.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

@Injectable()
export class FormOverlayService {
  private readonly logger = new Logger(FormOverlayService.name);
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }

  async createFormOverlay(dto: CreateFormOverlayDto) {
    const blueprintExists = await this.prisma.formBlueprint.findFirst({
      where: {
        id: dto.blueprintId,
        isDeleted: false,
      },
    });

    if (!blueprintExists) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Form Blueprint with ID ${dto.blueprintId} not found`,
      });
    }

    // Validate insurer registry exists
    const registryExists = await this.prisma.insurerRegistry.findFirst({
      where: {
        id: dto.iRegistryId,
        isDeleted: false,
      },
    });

    if (!registryExists) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Insurer Registry with ID ${dto.iRegistryId} not found`,
      });
    }

    try {
      const formOverlay = await this.repo.create<FormOverlay, Partial<FormOverlay>>(
        'formOverlay',
        {
          blueprintId: dto.blueprintId,
          iRegistryId: dto.iRegistryId,
          overlaySchema: dto.overlaySchema,
          overlayUiSchema: dto.overlayUiSchema,
          apiVersion: dto.apiVersion,
          overlayType: dto.overlayType,
          isActive: dto.isActive ?? true,
          createdBy: 'user001',
        }
      );

      return formOverlay;
    } catch (error) {
      this.logger.error('Error creating form overlay', error);
      throw error;
    }
  }

  async getFormOverlay(id: string) {
    const formOverlay = await this.repo.findFirst<FormOverlay>(
      'formOverlay',
      { id, isDeleted: false }
    );

    if (!formOverlay) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Form Overlay not found',
      });
    }

    return formOverlay;
  }

  async updateFormOverlay(dto: { id: string } & UpdateFormOverlayDto) {
    const existingOverlay = await this.repo.findFirst<FormOverlay>(
      'formOverlay',
      {
        id: dto.id,
        isDeleted: false,
      }
    );

    if (!existingOverlay) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Form Overlay not found',
      });
    }

    const updatedOverlay = await this.repo.update<FormOverlay, UpdateFormOverlayDto>(
      'formOverlay',
      { id: dto.id },
      {
        overlaySchema: dto.overlaySchema ?? existingOverlay.overlaySchema ,
        overlayUiSchema: dto.overlayUiSchema ?? existingOverlay.overlayUiSchema ?? undefined,
        apiVersion: dto.apiVersion ?? existingOverlay.apiVersion,
        overlayType: dto.overlayType ?? existingOverlay.overlayType ?? undefined,
        isActive: dto.isActive ?? existingOverlay.isActive,
        updatedBy: 'user002',
        updatedAt: new Date().toISOString(),
      }
    );

    this.logger.log(`Form Overlay updated: ${dto.id}`);
    return updatedOverlay;
  }

  async listFormOverlays(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
    isActive?: boolean;
    blueprintId?: string;
    iRegistryId?: string;
    apiVersion?: string;
    overlayType?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      isActive,
      blueprintId,
      iRegistryId,
      apiVersion,
      overlayType,
    } = payload;

    const where: Record<string, any> = { isDeleted: false };
    
    if (isActive !== undefined) where.isActive = isActive;
    if (blueprintId) where.blueprintId = blueprintId;
    if (iRegistryId) where.iRegistryId = iRegistryId;
    if (apiVersion) where.apiVersion = apiVersion;
    if (overlayType) where.overlayType = overlayType;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    const queryOptions = buildQueryOptions({
      entityName: 'formOverlay',
      filters: where,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const { dropdown: _unused, ...repoQuery } = queryOptions;

    const [items, totalItems] = await this.repo.runInTransaction(async () => [
      await this.repo.findAll<FormOverlay>('formOverlay', {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: repoQuery.select,
      }),
      await this.repo.count<FormOverlay>('formOverlay', repoQuery.where),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page, limit };
  }

  async deleteFormOverlays(
    ids: string[] | string,
    deletedBy?: string
  ): Promise<{ message: string; deletedIds: string[] }> {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existingOverlays = await this.repo.findAll<FormOverlay>('formOverlay', {
      where: {
        id: { in: idArray },
        isDeleted: false,
      },
    });

    if (!existingOverlays.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `No active form overlays found for the given IDs.`,
      });
    }

    const foundIds = existingOverlays.map(o => o.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Form Overlays with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      });
    }

    for (const overlay of existingOverlays) {
      try {
        await this.repo.update<FormOverlay, Partial<FormOverlay>>(
          'formOverlay',
          { id: overlay.id },
          {
            isDeleted: true,
            isActive: false,
            deletedBy: deletedBy || 'system',
            deletedAt: new Date().toISOString(),
          }
        );

        this.logger.log(`Successfully deleted form overlay: ${overlay.id}`);
      } catch (error) {
        this.logger.error(
          `Error deleting form overlay ${overlay.id}: ${error.message}`,
          error.stack
        );
      }
    }

    return {
      message: `Successfully deleted ${foundIds.length} form overlay(s).`,
      deletedIds: foundIds,
    };
  }
}