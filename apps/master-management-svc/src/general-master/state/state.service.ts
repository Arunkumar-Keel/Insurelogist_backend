import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralCountry } from '../country/interface/country.interface';
import { GeneralState } from './interface/state.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class StateService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createGeneralState(dto: CreateGeneralStateDto, meta?: any) {
    try {
      const country = await this.repo.findFirst<GeneralCountry>('generalCountry', {
        id: dto.countryId,
        isDeleted: false,
      });

      if (!country) {
        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_COUNTRY.NOT_FOUND
        );
      }

      // Check for duplicate state in the same country
      const existingState = await this.repo.findFirst<GeneralState>(
        'generalState',
        {
          countryId: dto.countryId,
          isDeleted: false,
          OR: [
            { name: dto.name },
            dto.code ? { code: dto.code } : undefined,
          ].filter(Boolean),
        } as any
      );
      if (existingState) {
        return ResponseFactory.conflict(
          ResponseMessages.GENERAL_STATE.ALREADY_EXISTS);
      }

      const displayName = dto.code ? `${dto.name} (${dto.code})` : dto.name;

      const newState = await this.repo.create<GeneralState, Partial<GeneralState>>(
        'generalState',
        {
          countryId: dto.countryId,
          name: dto.name,
          code: dto.code ?? '',
          displayName,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      this.auditHelper.log({
        entityTypeId: 'generalState',
        entityId: newState.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newState,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      this.logger.info(
        { action: 'CREATE_STATE_SUCCESS', stateId: newState.id, name: newState.name },
        'State created successfully'
      );

      return newState;
    } catch (error) {
      if (error.code === 'P2002' && error.meta?.target?.includes('code')) {
        return ResponseFactory.conflict('State code already exists in this country');
      }
      this.logger.error({ action: 'CREATE_STATE_ERROR', error: error.message }, 'Error creating state');
      this.auditHelper.log({
        entityTypeId: 'generalState',
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async getState(id: string, meta?: any) {
    try {
      const state = await this.repo.findActiveById<GeneralState>('generalState',
        id,
      );
      if (!state) {
        this.logger.warn(
          { action: 'VIEW', stateId: id },
          'State not found'
        );
        return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
      }
      const country = state.countryId
        ? await this.repo.findFirst<GeneralCountry>('generalCountry', {
          id: state.countryId,
          isDeleted: false,
        })
        : undefined;

      const formattedCountry = country && {
        id: country.id,
        name: country.name,
        code: country.code,
        displayName: country.displayName,
        isActive: country.isActive,
      };

      const response = {
        id: state.id,
        countryId: state.countryId,
        name: state.name,
        code: state.code,
        displayName: state.displayName,
        isActive: state.isActive,
        createdAt: state.createdAt,
        updatedAt: state.updatedAt,
        country: formattedCountry,
      };

      this.logger.info(
        { action: 'CREATE_STATE_SUCCESS', stateId: id },
        'State fetched successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalState',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: response,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      return response;
    }
    catch (error) {
      this.logger.error(
        { action: 'VIEW', stateId: id, error: error.message },
        'Error fetching state'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalState',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async listState(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false
  ): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    try {
      const queryOptions = buildQueryOptions({
        entityName: 'state',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const selectFields = dropdown
        ? Object.fromEntries((DROPDOWN_FIELDS['state'] || []).map(f => [f, true]))
        : repoQuery.select ?? {
          id: true,
          countryId: true,
          name: true,
          code: true,
          displayName: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        };

      if (dropdown) {
        const items = await this.repo.findAll<GeneralState>('generalState', {
          where: repoQuery.where,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        });

        return {
          items: items.map(s => {
            const obj: Record<string, any> = {};
            Object.keys(selectFields).forEach(key => {
              obj[key] = (s as any)[key];
            });
            return obj;
          }),
          total: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }

      const [items, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<GeneralState>('generalState', {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        }),
        await this.repo.count<GeneralState>('generalState', repoQuery.where),
      ]);

      const countryIds = Array.from(new Set(items.map(s => s.countryId).filter(Boolean)));
      const countries = await this.repo.findAll<GeneralCountry>('generalCountry', {
        where: { id: { in: countryIds }, isDeleted: false },
        select: Object.fromEntries((DROPDOWN_FIELDS['country'] || []).map(f => [f, true])),
      });

      const mappedItems = items.map(s => ({
        ...s,
        createdAt: s.createdAt?.toISOString() ?? null,
        updatedAt: s.updatedAt?.toISOString() ?? null,
        country: s.countryId ? countries.find(c => c.id === s.countryId) ?? null : null,
      }));

      const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

      return {
        items: mappedItems,
        total,
        currentPage: page,
        totalPages,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_STATE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing general state"
      );

      throw error;
    }
  }

  async updateState(id: string, dto: UpdateGeneralStateDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralState>('generalState', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_STATE_NOT_FOUND', stateId: id }, 'State not found');
        return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
      }

      if ((dto.name && dto.name !== existing.name) || (dto.code && dto.code !== existing.code)) {
        const duplicate = await this.repo.findFirst<GeneralState>(
          'generalState',
          {
            countryId: existing.countryId,
            isDeleted: false,
            OR: [
              dto.name ? { name: dto.name } : undefined,
              dto.code ? { code: dto.code } : undefined,
            ].filter(Boolean),
          } as any
        );

        if (duplicate) {
          return ResponseFactory.conflict(ResponseMessages.GENERAL_STATE.ALREADY_EXISTS);
        }
      }

      const finalName = dto.name ?? existing.name;
      const finalCode = dto.code ?? existing.code;
      const displayName = finalCode ? `${finalName} (${finalCode})` : finalName;

      const updated = await this.repo.update<GeneralState, Partial<GeneralState>>(
        'generalState',
        { id },
        {
          name: finalName,
          code: finalCode,
          displayName,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy
        }
      );
      this.logger.info(
        { action: 'UPDATE_STATE_SUCCESS', stateId: id },
        'State updated successfully'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalState',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return updated;
    }
    catch (error) {
      this.logger.error(
        { action: 'UPDATE_STATE_ERROR', stateId: id, error: error.message },
        'Error updating state'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalState',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async deleteState(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' }
        ]);
      }

      const existing = await this.repo.findAll<GeneralState>('generalState', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(state => state.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: 'DELETE_STATE_NOT_FOUND',
            notFoundIds,
          },
          `States not found or already deleted: ${notFoundIds.join(', ')}`
        );
        return ResponseFactory.notFound(
          `States with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        'generalState',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );


      this.logger.info(
        {
          action: 'DELETE_STATE_SUCCESS',
          deletedIds: foundIds,
          count: foundIds.length,
        },
        'States deleted successfully'
      );
      await this.auditHelper
        .log({
          entityTypeId: 'generalState',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch(err => console.error('Audit log failed', err));
    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_STATE_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting states'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalState',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',

        })
        .catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    }
  }





  //   async stateSearch(dto: SearchGeneralStateDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;
  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { name: { contains: term, mode: 'insensitive' } },
  //         { code: { contains: term, mode: 'insensitive' } },
  //         { displayName: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [states, total] = await this.prisma.$transaction([
  //       this.prisma.generalState.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         orderBy: { createdAt: 'desc' },
  //         include: { country: true },
  //       }),
  //       this.prisma.generalState.count({ where }),
  //     ]);

  //     const items = states.map(state => ({
  //       id: state.id,
  //       iplStateId: state.iplStateId,
  //       iplCountryId: state.iplCountryId,
  //       countryId: state.countryId,
  //       name: state.name,
  //       code: state.code,
  //       displayName: state.displayName,
  //       active: state.active,
  //       createdBy: state.createdBy,
  //       updatedBy: state.updatedBy,
  //       deleted: state.deleted,
  //       createdAt: state.createdAt,
  //       updatedAt: state.updatedAt,
  //       country: state.country
  //         ? {
  //           id: state.country.id,
  //           name: state.country.name,
  //           code: state.country.code,
  //           displayName: state.country.displayName,
  //           active: state.country.active,
  //         }
  //         : null,
  //     }));

  //     return {
  //       items,
  //       total,
  //       page,
  //       limit,
  //       totalPages: Math.ceil(total / limit)
  //     };
  //   }



}