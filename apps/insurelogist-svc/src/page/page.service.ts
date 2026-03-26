import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreatePageDto, UpdatePageDto } from './dto/page.dto';
import { Logger } from 'nestjs-pino';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class PageService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private PageToResponse(item: any): any {
    return {
      id: item?.id,
      pageName: item?.pageName,
      pageCode: item?.pageCode,
      description: item?.description,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updateBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt
    };
  }

  async createPage(payload: { meta?: any } & CreatePageDto) {
    const { meta, ...dto } = payload;

    try {

      const existingPage = await this.repo.findFirst<CreatePageDto>(
        'page',
        {
          pageCode: dto.pageCode,
          isDeleted: false

        });

      if (existingPage) {
        return ResponseFactory.conflict(
          ResponseMessages.Page.ALREADY_EXISTS);
      }

      // Create Page
      const page = await this.repo.create<CreatePageDto, Partial<CreatePageDto>>(
        'page',
        {
          pageName: dto.pageName,
          pageCode: dto.pageCode,
          description: dto.description,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy
        }
      );

      return this.PageToResponse(page);

    } catch (error) {

      this.logger.error(
        { action: 'CREATE_PAGE_ERROR', error: error.message },
        'Failed to create page',
      );

      await this.auditHelper.log({
        entityTypeId: 'Page',
        actionDesc: 'CREATE',
        sourceService: 'insurelogist-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err =>
        this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
      );

      throw error;
    }
  }

  async getpage(id: string, meta?: any) {
    try {

      const page = await this.repo.findFirst<any>('page', {
        id: id,
        isDeleted: false
      });

      if (!page) {
        return ResponseFactory.notFound(`Page with id ${id} not found`);
      }

      return this.PageToResponse(page);

    } catch (error) {

      this.logger.error({
        action: 'VIEW_PAGE_ERROR',
        pageId: id,
        error: error.message,
        stack: error.stack,
      }, 'Error fetching page details');

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'Page',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'insurelogist-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );
      }

      throw error;
    }
  }

 async listPage(pagination: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  try {

    const {
      page,
      limit,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = pagination;

    // Safe pagination
    const safePage = page && page > 0 ? page : 1;
    const safeLimit = limit && limit > 0 ? Math.min(limit, 100) : 10;

    const skip = (safePage - 1) * safeLimit;

    const where: any = {
      isDeleted: false,
      ...filters,
    };

    // Search support
    if (searchTerm) {
      where.OR = [
        { pageName: { contains: searchTerm, mode: 'insensitive' } },
        { pageCode: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    // Dropdown case
    if (dropdown) {

      const items = await this.repo.findAll<any>('page', {
        where,
        orderBy: { pageName: 'asc' },
        select: {
          id: true,
          pageName: true,
          pageCode: true,
        },
      });

      return {
        items,
        total: items.length,
        page: 1,
        limit: items.length,
        totalPages: 1,
      };
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('page', {
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: safeLimit,
      }),

      this.repo.count<any>('page', where),
    ]);

    return {
      items: items.map((item) => this.PageToResponse(item)),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    };

  } catch (error) {

    this.logger.error(
      {
        action: 'LIST_PAGE_ERROR',
        method: 'listPage',
        error: error.message,
        stack: error.stack,
      },
      'Error occurred while listing Page',
    );

    throw error;
  }
}



  async updatePage(
    id: string,
    dto: UpdatePageDto,
    meta?: any
  ) {
    try {

      const existingPage = await this.repo.findFirst<any>('page', {
        id: id,
        isDeleted: false
      });

      if (!existingPage) {
       return ResponseFactory.notFound(`Page with id ${id} not found`);
      }

      // Check duplicate pageCode if provided
      if (dto.pageCode) {
        const duplicate = await this.repo.findFirst<any>('page', {
          pageCode: dto.pageCode,
          isDeleted: false,
          NOT: { id }
        });

        if (duplicate) {
          return ResponseFactory.conflict(`Page with code ${dto.pageCode} already exists`);
        }
      }

      // Update page
      const updatedPage = await this.repo.update<any, Partial<UpdatePageDto>>(
        'page',
        { id },
        {
          ...dto,
          updatedBy: meta?.createdBy
        }
      );

      return this.PageToResponse(updatedPage);

    } catch (error) {

      this.logger.error(
        { action: 'UPDATE_PAGE_ERROR', error: error.message },
        'Failed to update page'
      );

      await this.auditHelper.log({
        entityTypeId: 'Page',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'insurelogist-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err =>
        this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
      );

      throw error;
    }
  }

 async deletePage(ids: string[] | string, meta?: any) {
  try {
    const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

    // Find existing pages
    const existingPages = await this.repo.findAll<any>(
      'page',
      { where: { id: { in: idArray }, isDeleted: false } }
    );

    if (!existingPages.length) {
      return ResponseFactory.notFound('No active pages found for the given IDs.');
    }

    const foundIds = existingPages.map(page => page.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      this.logger.warn({
        action: 'DELETE_PAGE_PARTIAL_NOT_FOUND',
        notFoundIds,
      }, `Some pages not found: ${notFoundIds.join(', ')}`);

      return ResponseFactory.notFound(
        `Pages with IDs ${notFoundIds.join(', ')} not found or already deleted.`
      );
    }

    // Soft delete pages
    await this.repo.updateMany(
      'page',
      { id: { in: foundIds } },
      {
        isDeleted: true,
        isActive: false,
        deletedAt: new Date(),
        deletedBy: meta?.createdBy
      }
    );

   

    await this.auditHelper.log({
      entityTypeId: 'Page',
      entityId: foundIds.join(','),
      actionDesc: 'DELETE',
      sourceService: 'insurelogist-svc',
      severity: 'INFO',
      deltaData: { deletedIds: foundIds },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
      performedByName: meta?.username,
      performedBy: meta?.createdBy,
      eventCategory: 'DOMAIN',
    }).catch(err =>
      this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
    );

    // return ResponseFactory.success('Page deleted successfully', {
    //   deletedIds: foundIds
    // });

  } catch (error) {

    this.logger.error(
      { action: 'DELETE_PAGE_ERROR', error: error.message },
      'Failed to delete page'
    );

    await this.auditHelper.log({
      entityTypeId: 'Page',
      actionDesc: 'DELETE',
      sourceService: 'insurelogist-svc',
      severity: 'ERROR',
      metadata: { error: error.message, stack: error.stack },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
      performedByName: meta?.username,
      performedBy: meta?.createdBy,
      eventCategory: 'DOMAIN',
    }).catch(err =>
      this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
    );

    throw error;
  }
}

}


