import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
@Injectable()
export class GeneralFinancerListMasterService {
    private readonly repo: RepositoryService;
    private readonly PATH_KEY = 'UPLOAD_PATH_GENERAL_FINANCER';

    constructor(private readonly prisma: PrismaService,
        private readonly auditHelper: AuditPublisher,
        @Inject('LOGGER') private readonly logger: Logger,
        private readonly fileUploadService: FileUploadService,
    ) {
        this.repo = new RepositoryService(prisma);
    }

    private buildFinancerLogoUrl(logoFilename?: string): string | undefined {
        return logoFilename
            ? this.fileUploadService.buildFileUrl(this.PATH_KEY, logoFilename) ?? undefined
            : undefined;
    }

    /**
     * Transform raw DB entity to response DTO with logo URL
     */
    private transformToResponse(financer: GeneralFinancerList): any {
        return {
            id: financer.id,
            name: financer.name,
            logo: this.buildFinancerLogoUrl(financer.logo),
            sortOrder: financer.sortOrder,
            isActive: financer.isActive as boolean,
            isDeleted: financer.isDeleted ?? false,
            createdAt: financer.createdAt as Date,
            updatedAt: financer.updatedAt as Date,
        };
    }

    private transformListToResponse(items: GeneralFinancerList[]): any[] {
        return items.map(item => this.transformToResponse(item));
    }


    async createGeneralFinancerListMaster(payload: { meta?: any } & CreateGeneralFinancerListDto) {
        const { meta, ...dto } = payload;
        try {

            const existingFinancer = await this.prisma.generalFinancerList.findFirst({
                where: { name: dto.name, isDeleted: false },
            });

            if (existingFinancer) {
                this.logger.warn(
                    { action: 'CREATE_FINANCERLIST_DUPLICATE', name: dto.name },
                    'Financer list entry already exists'
                );
                return ResponseFactory.conflict(ResponseMessages.GENERALFINANCERLISTMASTER.ALREADY_EXISTS);
            }

            const newFinancer: any = await this.prisma.generalFinancerList.create({
                data: {
                    name: dto.name,
                    sortOrder: dto.sortOrder ?? 0,
                    logo: dto.logo ?? '',
                    isActive: dto.isActive ?? true,
                    createdBy: meta?.createdBy,
                },
            });
            this.logger.info(
                { action: 'CREATE_FINANCERLIST_SUCCESS', id: newFinancer.id },
                'New financer list entry created successfully'
            );
            await this.auditHelper.log({
                entityTypeId: 'generalFinancerList',
                entityId: newFinancer.id,
                actionDesc: 'CREATE',
                sourceService: 'master-management-svc',
                severity: 'INFO',
                deltaData: newFinancer,
                requestId: meta?.requestId,
                correlationId: meta?.correlationId,
                ipAddress: meta?.ipAddress,
                userAgent: meta?.userAgent,
                performedByName: meta?.username,
                performedBy: meta?.createdBy,
                eventCategory: 'DOMAIN',
            }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
            const test = this.transformToResponse(newFinancer);
            return test
        } catch (error) {
            this.logger.error(
                {
                    action: 'CREATE',
                    name: dto.name,
                    error: error.message,
                    stack: error.stack,
                },
                'Error occurred while creating financer list entry'
            );
            await this.auditHelper.log({
                entityTypeId: 'generalFinancerList',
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
            }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
            throw error;

        }

    }

    async getGeneralFinancerListMaster(id: string, meta?: any) {
        try {
            const financer = await this.repo.findActiveById<GeneralFinancerList>(
                'generalFinancerList',
                id
            );

            if (!financer) {
                this.logger.warn({
                    action: 'GET_GENERAL_FINANCER_NOT_FOUND',
                    financerId: id,
                }, 'Financer not found');

                return ResponseFactory.notFound(ResponseMessages.GENERALFINANCERLISTMASTER.NOT_FOUND);
            }
            this.logger.info({
                action: 'GET_GENERAL_FINANCER_SUCCESS',
                financerId: financer.id,
                financerName: financer.name,
            }, 'Fetched financer successfully');
            if (meta?.authorization) {
                await this.auditHelper.log({
                    entityTypeId: 'generalFinancerList',
                    entityId: financer.id,
                    actionDesc: 'VIEW',
                    sourceService: 'master-management-svc',
                    severity: 'INFO',
                    deltaData: financer,
                    requestId: meta?.requestId,
                    correlationId: meta?.correlationId,
                    ipAddress: meta?.ipAddress,
                    userAgent: meta?.userAgent,
                    performedByName: meta?.username,
                    performedBy: meta?.createdBy,
                    eventCategory: 'DOMAIN',
                }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
            } return this.transformToResponse(financer);

        } catch (error) {
            this.logger.error({
                action: 'GET_GENERAL_FINANCER_ERROR',
                financerId: id,
                error: error.message,
                stack: error.stack,
            }, 'Error fetching financer details');
            if (meta?.authorization) {
                await this.auditHelper.log({
                    entityTypeId: 'generalFinancerList',
                    actionDesc: 'VIEW',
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
            } throw error;

        }
    }

    async listGeneralFinancerListMaster(
        page: number = 1,
        limit: number = 10,
        filters: {
            isActive?: boolean;
            isDeleted?: boolean;
            createdBy?: string;
            updatedBy?: string;
            name?: string;
        } = {},
        sortBy: string = 'sortOrder',
        sortOrder: 'asc' | 'desc' = 'desc',
        searchTerm?: string,
        dropdown: boolean = false
    ) {
        try {
            const enforcedFilters = {
                ...filters,
                isDeleted: false,
            };

            const { where, orderBy, take, skip, select } = buildQueryOptions({
                entityName: 'financer',
                filters: enforcedFilters,
                sortBy,
                sortOrder,
                searchTerm,
                page,
                limit,
                dropdown,
                deletedField: 'isDeleted',
            });

            let items: GeneralFinancerList[] = [];
            let total = 0;

            if (dropdown && select) {
                items = await this.repo.findAll<GeneralFinancerList>('generalFinancerList', {
                    where,
                    select,
                    orderBy,
                });
                total = items.length;
            } else {
                items = await this.repo.findAll<GeneralFinancerList>('generalFinancerList', {
                    where,
                    orderBy,
                    take,
                    skip,
                });
                total = await this.repo.count('generalFinancerList', where);
            }
            const itemsWithUrls = this.transformListToResponse(items);

            return {
                items: itemsWithUrls, totalItems: total, currentPage: dropdown ? 0 : page, totalPages: dropdown ? 0 : Math.ceil(total / limit),
            }

        } catch (error) {
            this.logger.error(
                {
                    action: "LIST_FINANCER_LIST_MASTER_ERROR",
                    error: error.message,
                    stack: error.stack,
                    filters,
                    page,
                    limit,
                },
                "Error occurred while listing financer list master"
            );
            throw error;
        }
    }


    async updateGeneralFinancerListMaster(id: string, dto: UpdateGeneralFinancerListDto, meta?: any) {
        try {
            const existing = await this.repo.findFirst<GeneralFinancerList>(
                'generalFinancerList',
                { id, isDeleted: false },
            );

            if (!existing) {
                this.logger.warn({
                    action: 'UPDATE_GENERAL_FINANCER_NOT_FOUND',
                    financerId: id,
                }, 'Financer not found for update');
                return ResponseFactory.notFound(ResponseMessages.GENERALFINANCERLISTMASTER.NOT_FOUND);
            }

            if (dto.name && dto.name !== existing.name) {
                const duplicate = await this.repo.findFirst<GeneralFinancerList>(
                    'generalFinancerList',
                    { name: dto.name, isDeleted: false },
                );

                if (duplicate) {
                    this.logger.warn({
                        action: 'UPDATE_GENERAL_FINANCER_DUPLICATE_NAME',
                        financerId: id,
                        duplicateName: dto.name,
                    }, 'Duplicate financer name detected');

                    return ResponseFactory.conflict(ResponseMessages.GENERALFINANCERLISTMASTER.ALREADY_EXISTS);
                }
            }

            const updated = await this.repo.update<GeneralFinancerList, Partial<GeneralFinancerList>>(
                'generalFinancerList',
                { id },
                {
                    name: dto.name ?? existing.name,
                    logo: dto.logo ?? existing.logo,
                    sortOrder: dto.sortOrder ?? existing.sortOrder,
                    isActive: dto.isActive ?? existing.isActive,
                    updatedAt: new Date(),
                    updatedBy: meta?.createdBy,
                },
            );
            this.logger.info({
                action: 'UPDATE_GENERAL_FINANCER_SUCCESS',
                financerId: id,
                updatedFields: dto,
            }, 'Financer updated successfully');
            await this.auditHelper.log({
                entityTypeId: 'generalFinancerList',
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

            return this.transformToResponse(updated);
        } catch (error) {
            this.logger.error({
                action: 'UPDATE_GENERAL_FINANCER_ERROR',
                financerId: id,
                error: error.message,
                stack: error.stack,
            }, 'Error updating financer record');

            await this.auditHelper.log({
                entityTypeId: 'generalFinancerList',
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



    async deleteGeneralFinancerListMaster(ids: string[] | string, meta?: any) {
        try {
            const idArray = Array.isArray(ids) ? ids : [ids];

            const existing = await this.repo.findAll<GeneralFinancerList>(
                'generalFinancerList',
                {
                    where: {
                        id: { in: idArray },
                        isDeleted: false,
                    },
                },
            );
            if (!existing.length) {
                return ResponseFactory.notFound('No active financer found for the given IDs.');
            }

            const foundIds = existing.map(financer => financer.id);
            const notFoundIds = idArray.filter(id => !foundIds.includes(id));

            if (notFoundIds.length > 0) {
                this.logger.warn({
                    action: 'DELETE_GENERAL_FINANCER_PARTIAL_NOT_FOUND',
                    notFoundIds,
                }, `Some financers not found: ${notFoundIds.join(', ')}`);

                return ResponseFactory.notFound(
                    `Financers with IDs ${notFoundIds.join(', ')} not found or already deleted`,
                );
            }

            await this.repo.updateMany(
                'generalFinancerList',
                {
                    id: { in: foundIds },
                },
                {
                    isDeleted: true,
                    deletedAt: new Date(),
                    deletedBy: meta?.createdBy,
                },
            );
            this.logger.info({
                action: 'DELETE_GENERAL_FINANCER_SUCCESS',
                deletedIds: foundIds,
            }, 'Financer(s) soft deleted successfully');

            await this.auditHelper.log({
                entityTypeId: 'generalFinancerList',
                entityId: foundIds.join(','),
                actionDesc: 'DELETE',
                sourceService: 'master-management-svc',
                severity: 'INFO',
                metadata: { deletedIds: foundIds },
                requestId: meta?.requestId,
                correlationId: meta?.correlationId,
                ipAddress: meta?.ipAddress,
                userAgent: meta?.userAgent,
                performedByName: meta?.username,
                performedBy: meta?.createdBy,
                eventCategory: 'DOMAIN',
            }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
        } catch (error) {
            await this.auditHelper.log({
                actionDesc: 'DELETE',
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
            }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
            throw error;
        }
    }



    //   async GeneralFinancerListMasterSearch(dto: SearchGeneralFinancerListDto) {
    //     const { page = 1, limit = 10, search } = dto;
    //     const skip = (page - 1) * limit;
    //     const where: any = { deleted: false };

    //     if (search && search.trim() !== '') {
    //       const term = search.trim();
    //       where.OR = [
    //         { name: { contains: term, mode: 'insensitive' } },
    //         { iplFinancerId: { contains: term, mode: 'insensitive' } },
    //       ];
    //     }

    //     const [items, total] = await this.prisma.$transaction([
    //       this.prisma.generalFinancerList.findMany({
    //         skip,
    //         take: limit,
    //         where,
    //         orderBy: { sortOrder: 'desc', name: 'asc' },
    //       }),
    //       this.prisma.generalFinancerList.count({ where }),
    //     ]);

    //     return { 
    //       items, 
    //       total, 
    //       page, 
    //       limit,
    //       totalPages: Math.ceil(total / limit)
    //     };
    //   }
}