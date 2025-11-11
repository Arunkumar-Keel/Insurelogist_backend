import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';
import { GeneralBank } from './interface/general-bank.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';

@Injectable()
export class GeneralBankService {
  private readonly logger = new Logger(GeneralBankService.name);
  private readonly repo: RepositoryService;
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createGeneralBank(dto: CreateGeneralBankDto) {
    try {
      const existingBank = await this.repo.findFirst<GeneralBank>(
        'generalBank',
        { name: dto.name, isDeleted: false }
      );

      if (existingBank) {
        console.log('entered expected block');
        throw new RpcException(`Bank with name '${dto.name}' already exists`);
      }

      const bank = await this.repo.create<GeneralBank, Partial<GeneralBank>>(
        'generalBank',
        {
          name: dto.name,
          logo: dto.logo,
          isActive: dto.isActive ?? true,
        }
      );

      return bank;
    } catch (error) {
      console.log(error, 'Bank');
      throw error;
    }
  }

  async getGeneralBank(id: string) {
    const generalBank = await this.repo.findFirst<GeneralBank>(
      'generalBank',
      { id, isDeleted: false }
    );

    if (!generalBank) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.GENERALBANK.NOT_FOUND,
      });
    }

    return generalBank;
  }

  async updateBank(dto: { id: string } & UpdateGeneralBankDto) {
    const existingBank = await this.repo.findFirst<GeneralBank>(
      'generalBank',
      {
        id: dto.id,
        isDeleted: false,
      }
    );

    if (!existingBank) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.GENERALBANK.NOT_FOUND,
      });
    }

    // Check if name is being changed and if new name already exists
    if (dto.name && dto.name !== existingBank.name) {
      const duplicateBank = await this.repo.findFirst<GeneralBank>(
        'generalBank',
        {
          name: dto.name,
          isDeleted: false,
        }
      );

      if (duplicateBank && duplicateBank.id !== dto.id) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Bank with name '${dto.name}' already exists`,
        });
      }
    }

    const updatedBank = await this.repo.update<GeneralBank, UpdateGeneralBankDto>(
      'generalBank',
      { id: dto.id },
      {
        name: dto.name ?? existingBank.name,
        logo: dto.logo ?? existingBank.logo,
        isActive: dto.isActive ?? existingBank.isActive,
        updatedAt: new Date(),
      }
    );

    this.logger.log(`Bank updated in database: ${dto.id}`);
    return updatedBank;
  }

  async listGeneralBank(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;

    const where: Record<string, any> = { isDeleted: false };
    if (filters.isActive === true || filters.isActive === 'true') where.isActive = true;
    else if (filters.isActive === false || filters.isActive === 'false') where.isActive = false;

    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    const queryOptions = buildQueryOptions({
      entityName: 'generalBank',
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
      await this.repo.findAll<GeneralBank>('generalBank', {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: repoQuery.select,
      }),
      await this.repo.count<GeneralBank>('generalBank', repoQuery.where),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page, limit };
  }

  async deleteGeneralBank(ids: string[] | string): Promise<{ message: string; deletedIds: string[] }> {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existingBanks = await this.repo.findAll<GeneralBank>('generalBank', {
      where: {
        id: { in: idArray },
        isDeleted: false,
      },
    });

    if (!existingBanks.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `No active banks found for the given IDs.`,
      });
    }

    const foundIds = existingBanks.map(b => b.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Banks with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      });
    }

    for (const bank of existingBanks) {
      try {
        if (bank.logo) {
          this.logger.log(`Deleting logo for bank ${bank.id}: ${bank.logo}`);
          
          await this.fileUploadService.deleteFile('general_bank', bank.logo).catch((error) => {
            this.logger.warn(
              `Failed to delete logo for bank ${bank.id}: ${error.message}`
            );
          });
        }

        await this.repo.update<GeneralBank, Partial<GeneralBank>>(
          'generalBank',
          { id: bank.id },
          { 
            isDeleted: true, 
            isActive: false, 
          }
        );

        this.logger.log(`Successfully deleted bank: ${bank.id}`);
      } catch (error) {
        this.logger.error(
          `Error deleting bank ${bank.id}: ${error.message}`,
          error.stack
        );
      }
    }

    return {
      message: `Successfully deleted ${foundIds.length} bank(s).`,
      deletedIds: foundIds,
    };
  }
}