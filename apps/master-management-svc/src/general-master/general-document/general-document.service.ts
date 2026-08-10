import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { ResponseFactory } from '@app/shared';
import { CreateGeneralDocumentDto, UpdateGeneralDocumentDto, ListGeneralDocumentMasterDto } from './dto/general-document.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralDocumentService {
  private readonly logger = new Logger(GeneralDocumentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
  ) {}

  private mapDocument(doc: any) {
    if (!doc) return null;
    return {
      id: doc.id,
      entityTypeId: doc.entityTypeId,
      entityId: doc.entityId,
      documentType: doc.documentType,
      title: doc.title,
      uin: doc.uin ?? '',
      version: doc.version ?? '',
      language: doc.language ?? 'en',
      fileUrl: doc.fileUrl,
      fileSizeBytes: doc.fileSizeBytes ?? 0,
      effectiveFrom: doc.effectiveFrom ? doc.effectiveFrom.toISOString() : '',
      effectiveTo: doc.effectiveTo ? doc.effectiveTo.toISOString() : '',
      sortOrder: doc.sortOrder ?? 0,
      isActive: doc.isActive ?? true,
      isDeleted: doc.isDeleted ?? false,
      createdBy: doc.createdBy ?? '',
      updatedBy: doc.updatedBy ?? '',
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : '',
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : '',
      entityTypeName: doc.entityType?.name ?? '',
    };
  }

  async createDocument(dto: CreateGeneralDocumentDto, meta?: any) {
    try {
      const entityType = await this.prisma.generalEntityType.findUnique({
        where: { id: dto.entityTypeId },
      });

      if (!entityType) {
        throw ResponseFactory.notFound(`GeneralEntityType not found for id: ${dto.entityTypeId}`);
      }

      const doc = await this.prisma.generalDocument.create({
        data: {
          entityTypeId: dto.entityTypeId,
          entityId: dto.entityId,
          documentType: dto.documentType as any,
          title: dto.title,
          uin: dto.uin ?? null,
          version: dto.version ?? null,
          language: dto.language ?? 'en',
          fileUrl: dto.fileUrl,
          fileSizeBytes: dto.fileSizeBytes ?? null,
          effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : null,
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
          sortOrder: dto.sortOrder ?? 0,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy ?? 'system',
        },
        include: { entityType: true },
      });

      await this.auditHelper
        .log({
          entityTypeId: 'generalDocument',
          entityId: doc.id,
          actionDesc: 'CREATE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: doc,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => this.logger.error('Audit log failed', err));

      return this.mapDocument(doc);
    } catch (error) {
      this.logger.error('Failed to create general document', error);
      throw error;
    }
  }

  async getDocument(id: string, meta?: any) {
    const doc = await this.prisma.generalDocument.findFirst({
      where: { id, isDeleted: false },
      include: { entityType: true },
    });

    if (!doc) {
      throw ResponseFactory.notFound(`GeneralDocument not found for id: ${id}`);
    }

    return this.mapDocument(doc);
  }

  async updateDocument(id: string, dto: UpdateGeneralDocumentDto, meta?: any) {
    const existing = await this.prisma.generalDocument.findFirst({
      where: { id, isDeleted: false },
    });

    if (!existing) {
      throw ResponseFactory.notFound(`GeneralDocument not found for id: ${id}`);
    }

    if (dto.entityTypeId) {
      const entityType = await this.prisma.generalEntityType.findUnique({
        where: { id: dto.entityTypeId },
      });
      if (!entityType) {
        throw ResponseFactory.notFound(`GeneralEntityType not found for id: ${dto.entityTypeId}`);
      }
    }

    const updated = await this.prisma.generalDocument.update({
      where: { id },
      data: {
        entityTypeId: dto.entityTypeId,
        entityId: dto.entityId,
        documentType: dto.documentType as any,
        title: dto.title,
        uin: dto.uin !== undefined ? dto.uin : undefined,
        version: dto.version !== undefined ? dto.version : undefined,
        language: dto.language !== undefined ? dto.language : undefined,
        fileUrl: dto.fileUrl,
        fileSizeBytes: dto.fileSizeBytes !== undefined ? dto.fileSizeBytes : undefined,
        effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : undefined,
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : undefined,
        sortOrder: dto.sortOrder !== undefined ? dto.sortOrder : undefined,
        isActive: dto.isActive !== undefined ? dto.isActive : undefined,
        updatedBy: meta?.createdBy ?? 'system',
      },
      include: { entityType: true },
    });

    await this.auditHelper
      .log({
        entityTypeId: 'generalDocument',
        entityId: updated.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      })
      .catch((err) => this.logger.error('Audit log failed', err));

    return this.mapDocument(updated);
  }

  async listDocuments(queryPayload: ListGeneralDocumentMasterDto) {
    const {
      page = 1,
      limit = 10,
      entityTypeId,
      entityId,
      documentType,
      title,
      uin,
      isActive,
      isDeleted = false,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
    } = queryPayload;

    const filters: Record<string, any> = {};
    if (entityTypeId) filters.entityTypeId = entityTypeId;
    if (entityId) filters.entityId = entityId;
    if (documentType) filters.documentType = documentType;
    if (title) filters.title = title;
    if (uin) filters.uin = uin;
    if (isActive !== undefined) filters.isActive = isActive;

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: 'generalDocument',
      filters,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown: false,
      deletedField: 'isDeleted',
    });

    where.isDeleted = isDeleted;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalDocument.findMany({
        where,
        orderBy,
        take,
        skip,
        include: { entityType: true },
      }),
      this.prisma.generalDocument.count({ where }),
    ]);

    return {
      items: items.map((doc) => this.mapDocument(doc)),
      totalItems,
      currentPage: page,
      totalPages: limit > 0 ? Math.ceil(totalItems / limit) : 1,
    };
  }

  async deleteDocument(ids: string[], meta?: any) {
    const validIds = ids.filter(Boolean);
    if (!validIds.length) return;

    await this.prisma.generalDocument.updateMany({
      where: { id: { in: validIds } },
      data: {
        isDeleted: true,
        isActive: false,
        deletedAt: new Date(),
        deletedBy: meta?.createdBy ?? 'system',
      },
    });

    await this.auditHelper
      .log({
        entityTypeId: 'generalDocument',
        entityId: validIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { deletedIds: validIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      })
      .catch((err) => this.logger.error('Audit log failed', err));
  }
}
