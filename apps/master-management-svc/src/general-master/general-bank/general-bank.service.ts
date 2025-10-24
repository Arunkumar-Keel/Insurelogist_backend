import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';
import { GeneralBank } from './interface/general-bank.interface';
import { ResponseFactory } from '@app/shared';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Injectable()
export class GeneralBankService {
  private readonly repo: RepositoryService;
  
      constructor(private readonly prisma: PrismaService) {
          this.repo = new RepositoryService(prisma);
      }
  async createGeneralBank(dto: CreateGeneralBankDto) {
  const existingBank = await this.repo.findFirst<GeneralBank>(
    'generalBank',
    { name: dto.name, isDeleted: false }
  );

  if (existingBank) {
    return ResponseFactory.conflict(ResponseMessages.GENERALBANK.ALREADY_EXISTS);
  }

  const newBank = await this.repo.create<GeneralBank, Partial<GeneralBank>>(
    'generalBank',
    {
      name: dto.name,
      isActive: dto.isActive ?? true,
      isDeleted: false,
      createdAt: new Date(),
    }
  );

  return  newBank;
}


  async getGeneralBank(id: string) {
  const generalBank = await this.repo.findFirst<GeneralBank>(
    'generalBank',
    { id, isDeleted: false } 
  );

  if (!generalBank) {
    return ResponseFactory.notFound(ResponseMessages.GENERALBANK.NOT_FOUND);
  }

  return  generalBank;
}

  async updateBank(dto: { id: string } & UpdateGeneralBankDto) {
  const existing = await this.repo.findFirst<GeneralBank>(
    'generalBank',
    { id: dto.id, isDeleted: false } 
  );

  if (!existing) {
    return ResponseFactory.notFound(ResponseMessages.GENERALBANK.NOT_FOUND);
  }

  const { id, ...updateData } = dto;

  const updatedBank = await this.repo.update<GeneralBank, Partial<GeneralBank>>(
    'generalBank',
    { id },       
    { 
      ...updateData,
      updatedAt: new Date() 
    }
  );

  return updatedBank;
}

async listGeneralBank(payload: {
  page: number;
  limit: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  dropdown?: boolean;
}) {
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'generalBank',
    filters: { isActive: payload.isActive },
    searchTerm: payload.searchTerm,
    sortBy: payload.sortBy,
    sortOrder: payload.sortOrder,
    page: payload.page,
    limit: payload.limit,
    dropdown: payload.dropdown,
    deletedField: 'isDeleted',
  });

  const items = await this.repo.findAll<GeneralBank>('generalBank', { where, orderBy, take, skip, select });
  const totalItems = await this.repo.count<GeneralBank>('generalBank', where);

  return {
    items,
    totalItems,
    currentPage: payload.page,
    totalPages: Math.ceil(totalItems / payload.limit),
  };
}




  async deleteGeneralBank(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

  const existingBanks = await this.repo.findAll<GeneralBank>('generalBank', {
    where: { id: { in: idArray }, isDeleted: false },
  });

  if (!existingBanks.length) {
    return ResponseFactory.notFound(
      `Banks with IDs ${idArray.join(', ')} not found or already deleted`,
    );
  }

  const foundIds = existingBanks.map(bank => bank.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    return ResponseFactory.notFound(
      `Banks with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    );
  }

  await this.repo.updateMany(
    'generalBank',
    { id: { in: foundIds } },
    { isDeleted: true, updatedAt: new Date() },
  );

 
}


}
