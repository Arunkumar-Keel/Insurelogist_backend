import { Injectable } from '@nestjs/common';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class GeneralFinancerListMasterService {
    private readonly repo: RepositoryService;

    constructor(private readonly prisma: PrismaService) {
        this.repo = new RepositoryService(prisma);
    }

    async createGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
        const existingFinancer = await this.prisma.generalFinancerList.findFirst({
            where: { name: dto.name, isDeleted: false },
        });

        if (existingFinancer) {
            return ResponseFactory.conflict(ResponseMessages.GENERALFINANCERLISTMASTER.ALREADY_EXISTS);
        }

        const newFinancer = await this.prisma.generalFinancerList.create({
            data: {
                name: dto.name,
                sortOrder: dto.sortOrder ?? 0,
                isActive: dto.isActive ?? true,
            },
        });
        return newFinancer;
    }





    async getGeneralFinancerListMaster(id: string) {
        const financer = await this.repo.findFirst<GeneralFinancerList>(
            'generalFinancerList',
            { id, isDeleted: false }
        );

        if (!financer) {
            return ResponseFactory.notFound(ResponseMessages.GENERALFINANCERLISTMASTER.NOT_FOUND);
        }

        return financer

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

        return {
            items, totalItems: total, currentPage: dropdown ? 0 : page, totalPages: dropdown ? 0 : Math.ceil(total / limit),
        }

    }


    async updateGeneralFinancerListMaster(id: string, dto: UpdateGeneralFinancerListDto) {
        const existing = await this.repo.findFirst<GeneralFinancerList>(
            'generalFinancerList',
            { id, isDeleted: false },
        );

        if (!existing) {
            return ResponseFactory.notFound(ResponseMessages.GENERALFINANCERLISTMASTER.NOT_FOUND);
        }

        if (dto.name && dto.name !== existing.name) {
            const duplicate = await this.repo.findFirst<GeneralFinancerList>(
                'generalFinancerList',
                { name: dto.name, isDeleted: false },
            );

            if (duplicate) {
                return ResponseFactory.conflict(ResponseMessages.GENERALFINANCERLISTMASTER.ALREADY_EXISTS);
            }
        }

        const updated = await this.repo.update<GeneralFinancerList, Partial<GeneralFinancerList>>(
            'generalFinancerList',
            { id },
            {
                name: dto.name ?? existing.name,
                sortOrder: dto.sortOrder ?? existing.sortOrder,
                isActive: dto.isActive ?? existing.isActive,
                updatedAt: new Date(),
            },
        );

        return updated;
    }



    async deleteGeneralFinancerListMaster(ids: string[] | string) {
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

        const foundIds = existing.map(financer => financer.id);
        const notFoundIds = idArray.filter(id => !foundIds.includes(id));

        if (notFoundIds.length > 0) {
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
                updatedAt: new Date(),
            },
        );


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