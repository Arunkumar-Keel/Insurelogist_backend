import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralCountry } from './interface/country.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
// import type { Logger } from 'pino';
@Injectable()
export class CountryService {
    private readonly repo: RepositoryService;
    constructor(
        private readonly prisma: PrismaService,
        private readonly auditHelper: AuditPublisher,
        // @Inject('LOGGER') private readonly logger: Logger,
    ) {
        this.repo = new RepositoryService(prisma);
    }


    async createGeneralCountry(payload: { meta?: any } & CreateGeneralCountryDto) {
        const { meta, ...dto } = payload;
        try {
            const existingCountry = await this.repo.findFirst<GeneralCountry>('generalCountry', {
                name: dto.name,
                code: dto.code,
                isDeleted: false,
            });

            if (existingCountry) {
                // this.logger.warn(
                //     {
                //         action: 'CREATE_COUNTRY_DUPLICATE',
                //         name: dto.name,
                //         code: dto.code,
                //         requestId: meta?.requestId,
                //     },
                //     'Country already exists',
                // );
                return ResponseFactory.conflict('Country already exists');
            }

            const displayName = dto.code ? `${dto.name} (${dto.code})` : dto.name;

            const newCountry = await this.repo.create<GeneralCountry, Partial<GeneralCountry>>(
                'generalCountry',
                {
                    name: dto.name,
                    code: dto.code ?? '',
                    displayName,
                    isActive: dto.isActive ?? true,
                },
            );
            // this.logger.info(
            //     {
            //         action: 'CREATE_COUNTRY_SUCCESS',
            //         id: newCountry.id,
            //         name: newCountry.name,
            //         code: newCountry.code,
            //         requestId: meta?.requestId,
            //     },
            //     'Country created successfully',
            // );

            // Fire-and-forget audit for success
            this.auditHelper.log({
                entityTypeId: 'generalCountry',
                entityId: newCountry.id,
                actionDesc: 'CREATE',
                sourceService: 'master-service',
                severity: 'INFO',
                status: 'PROCESSED',
                fullAfterData: newCountry,
                requestId: meta?.requestId,
                correlationId: meta?.correlationId,
                ipAddress: meta?.ipAddress,
                userAgent: meta?.userAgent,
            }).catch(err => console.error('Audit log failed', err));

            return newCountry;
        } catch (error) {
            this.auditHelper.log({
                entityTypeId: 'generalCountry',
                actionDesc: 'CREATE_ERROR',
                sourceService: 'master-service',
                severity: 'ERROR',
                status: 'PENDING',
                metadata: { error: error.message },
                requestId: meta?.requestId,
                correlationId: meta?.correlationId,
                ipAddress: meta?.ipAddress,
                userAgent: meta?.userAgent,
            }).catch(err => console.error('Audit log failed', err));

            // Throw the actual business error for API response
            throw error;
        }
    }


    async getCountry(id: string) {
        const country = await this.repo.findFirst<GeneralCountry>('generalCountry', {
            id,
            isDeleted: false,
        });

        if (!country) {
            return ResponseFactory.notFound(ResponseMessages.GENERAL_COUNTRY.NOT_FOUND);
        }
        return country;
    }



    async listCountry(
        page: number,
        limit: number,
        filters: Record<string, any> = {},
        sortBy: string = "createdAt",
        sortOrder: "asc" | "desc" = "desc",
        searchTerm?: string,
        dropdown: boolean = false
    ) {
        const queryOptions = buildQueryOptions({
            entityName: "country",
            filters,
            searchTerm,
            sortBy,
            sortOrder,
            page,
            limit,
            dropdown,
            deletedField: "isDeleted",
        });
        const { dropdown: _unused, ...repoQuery } = queryOptions;

        const selectFields = repoQuery.select && Object.keys(repoQuery.select).length > 0
            ? repoQuery.select
            : { id: true, name: true, code: true, displayName: true, isActive: true, createdAt: true, updatedAt: true };
        const [items, total] = await this.repo.runInTransaction(async () => [
            await this.repo.findAll<GeneralCountry>("generalCountry", {
                where: repoQuery.where,
                skip: repoQuery.skip,
                take: repoQuery.take,
                orderBy: repoQuery.orderBy,
                select: selectFields,
            }),
            await this.repo.count<GeneralCountry>("generalCountry", repoQuery.where),
        ]);

        const totalPages = Math.ceil(total / limit);

        return {
            items,
            total,
            currentPage: page,
            totalPages,
            limit,
            dropdown,
        };
    }


    async updateCountry(id: string, dto: UpdateGeneralCountryDto) {
        const existing = await this.repo.findFirst<GeneralCountry>('generalCountry', {
            id,
            isDeleted: false,
        });

        if (!existing) {
            return ResponseFactory.notFound(ResponseMessages.GENERAL_COUNTRY.NOT_FOUND);
        }

        if (
            (dto.name && dto.name !== existing.name) ||
            (dto.code && dto.code !== existing.code)
        ) {
            const duplicate = await this.repo.findFirst<GeneralCountry>('generalCountry', {
                name: dto.name ?? existing.name,
                code: dto.code ?? existing.code,
                isDeleted: false,
            });

            if (duplicate) {
                return ResponseFactory.conflict(ResponseMessages.GENERAL_COUNTRY.ALREADY_EXISTS);
            }
        }

        const finalName = dto.name ?? existing.name;
        const finalCode = dto.code ?? existing.code;
        const displayName = finalCode ? `${finalName} (${finalCode})` : finalName;

        const updated = await this.repo.update<GeneralCountry, Partial<GeneralCountry>>(
            'generalCountry',
            { id },
            {
                name: finalName,
                code: finalCode,
                displayName,
                isActive: dto.isActive ?? existing.isActive,
            }
        );
        return updated
    }


    async deleteCountry(ids: string[]) {
        const idArray = Array.isArray(ids) ? ids : [ids];
        const validIds = idArray.filter(id => id && id.trim() !== '');

        if (validIds.length === 0) {
            throw new RpcException({
                code: status.INVALID_ARGUMENT,
                message: 'No valid IDs provided for deletion',
            });
        } const existingCountries = await this.prisma.generalCountry.findMany({
            where: {
                id: { in: validIds },
                isDeleted: false
            },
        });

        const foundIds = existingCountries.map(country => country.id);
        const notFoundIds = validIds.filter(id => !foundIds.includes(id));

        if (notFoundIds.length > 0) {
            throw new RpcException({
                code: status.NOT_FOUND,
                message: `Countries with IDs ${notFoundIds.join(', ')} not found or already deleted`,
            });
        }

        // Soft delete all countries
        await this.prisma.generalCountry.updateMany({
            where: {
                id: { in: foundIds }
            },
            data: {
                isDeleted: true,
                updatedAt: new Date()
            },
        });


    }

    //   async countrySearch(dto: SearchGeneralCountryDto) {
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

    //     const [items, total] = await this.prisma.$transaction([
    //       this.prisma.generalCountry.findMany({
    //         skip,
    //         take: limit,
    //         where,
    //         orderBy: { createdAt: 'desc' },
    //       }),
    //       this.prisma.generalCountry.count({ where }),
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