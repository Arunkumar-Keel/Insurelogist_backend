import { Injectable, Logger } from '@nestjs/common';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCountry } from './interface/country.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class CountryService {
  private readonly logger = new Logger(CountryService.name);
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly fileUploadService: FileUploadService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createGeneralCountry(dto: CreateGeneralCountryDto ) {
    try {
      const existingCountry = await this.repo.findFirst<GeneralCountry>('generalCountry', {
        name: dto.name,
        code: dto.code,
        isDeleted: false
      });

      if (existingCountry) {
        return ResponseFactory.conflict(ResponseMessages.GENERAL_COUNTRY.ALREADY_EXISTS)
      }

      const displayName = dto.code ? `${dto.name} (${dto.code})` : dto.name;

      const newCountry = await this.repo.create<GeneralCountry, Partial<GeneralCountry>>(
        'generalCountry',
        {
          name: dto.name,
          code: dto.code ?? '',
          displayName,
          logo: dto.logo,
          isActive: dto.isActive ?? true,
        }
      );

      await this.auditHelper.log({
        entityId: newCountry.id,
        actionDesc: 'CREATE',
        performedByName: 'system',
        severity: "INFO",
        status: "PROCESSED",
        fullAfterData: newCountry,
        sourceService: 'master-service',
      });

      return newCountry;
    } catch (error) {
      await this.auditHelper.log({
        actionDesc: 'CREATE',
        severity: "ERROR",
        status: "PENDING",
        metadata: { error: error.message, stack: error.stack },
      });

      throw error;
    }
  }

  async getCountry(id: string) {
    const country = await this.repo.findFirst<GeneralCountry>('generalCountry', {
      id,
      isDeleted: false,
    });

    if (!country) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.GENERAL_COUNTRY.NOT_FOUND,
      });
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
      : { id: true, name: true, code: true, displayName: true, logo: true, isActive: true, createdAt: true, updatedAt: true };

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

    console.log(items, "uhuh")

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
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.GENERAL_COUNTRY.NOT_FOUND,
      });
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

      if (duplicate && duplicate.id !== id) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with name '${dto.name ?? existing.name}' already exists`,
        });
      }
    }

    const finalName = dto.name ?? existing.name;
    const finalCode = dto.code ?? existing.code;
    const displayName = finalCode ? `${finalName} - ${finalCode}` : finalName;

    const updated = await this.repo.update<GeneralCountry, Partial<GeneralCountry>>(
      'generalCountry',
      { id },
      {
        name: finalName,
        code: finalCode,
        displayName,
        logo: dto.logo ?? existing.logo,
        isActive: dto.isActive ?? existing.isActive,
        updatedAt: new Date(),
      }
    );

    this.logger.log(`Country updated in database: ${id}`);
    return updated;
  }

  async deleteCountry(ids: string[]): Promise<{ message: string; deletedIds: string[] }> {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter(id => id && id.trim() !== '');

    if (validIds.length === 0) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No valid IDs provided for deletion',
      });
    }

    const existingCountries = await this.repo.findAll<GeneralCountry>('generalCountry', {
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

    for (const country of existingCountries) {
      try {
        if (country.logo) {
          this.logger.log(`Deleting logo for country ${country.id}: ${country.logo}`);

          await this.fileUploadService.deleteFile('general_country', country.logo).catch((error) => {
            this.logger.warn(
              `Failed to delete logo for country ${country.id}: ${error.message}`
            );
          });
        }

        await this.repo.update<GeneralCountry, Partial<GeneralCountry>>(
          'generalCountry',
          { id: country.id },
          {
            isDeleted: true,
            isActive: false,
            deletedAt: new Date()
          }
        );

        this.logger.log(`Successfully deleted country: ${country.id}`);
      } catch (error) {
        this.logger.error(
          `Error deleting country ${country.id}: ${error.message}`,
          error.stack
        );
      }
    }

    return {
      message: `Successfully deleted ${foundIds.length} country(ies).`,
      deletedIds: foundIds,
    };
  }
}