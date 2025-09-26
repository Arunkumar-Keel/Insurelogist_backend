import { Injectable, NotFoundException } from '@nestjs/common';
import {CreateGeneralCountryDto, SearchGeneralCountryDto,UpdateGeneralCountryDto } from './dto/country.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

@Injectable()
export class CountryService {
   constructor(
        private readonly prisma: PrismaService
      ) { }
     async createGeneralCountry(dto: CreateGeneralCountryDto) {
        try {
          // Find the last created country to generate the next ID
          const lastCountry = await this.prisma.generalCountry.findFirst({
            orderBy: { createdAt: 'desc' },
          });
    
          let newIdNumber = 1;
          if (lastCountry?.iplCountryId) {
            const match = lastCountry.iplCountryId.match(/(\d+)$/);
            if (match) {
              newIdNumber = parseInt(match[1], 10) + 1;
            }
          }
    
          const iplCountryId = `${dto.code}${newIdNumber.toString().padStart(4, '0')}`;
    
          return await this.prisma.generalCountry.create({
            data: {
              iplCountryId,
              name: dto.name,
              code: dto.code,
              displayName: dto.displayName,
              active: dto.active ?? true,
            },
          });
        } catch (err: any) {
          if (err.code === 'P2002') {
            // Unique constraint error
            throw new RpcException({
              code: status.ALREADY_EXISTS,
              message: `Country with this ${err.meta?.target?.join(', ')} already exists`,
            });
          }
    
          throw new RpcException({
            code: status.INTERNAL,
            message: err.message || 'Internal server error',
          });
        }
      }
    
      async listCountryAll() {
        const country = await this.prisma.generalCountry.findMany();
    
        if (country.length === 0) throw new NotFoundException('No  country value found');
    
        return { items: country };
      }
      async getCountry(id: string) {
        const country = await this.prisma.generalCountry.findUnique({
          where: { id },
        });
        if (!country) throw new NotFoundException(`Country Value with ID ${id} not found`);
        return country;
      }
      async listCountry(
        page: number,
        limit: number,
        filters: {
          name?: string;
          code?: string;
          displayName?: string;
          active?: boolean;
          createdBy?: string;
          updatedBy?: string;
          deleted?: boolean;
        }
      ): Promise<{ items: any[]; total: number }> {
        const where: any = {};
    
        if (filters.name) {
          where.name = { contains: filters.name, mode: 'insensitive' };
        }
        if (filters.code) {
          where.code = { contains: filters.code, mode: 'insensitive' };
        }
        if (filters.displayName) {
          where.displayName = { contains: filters.displayName, mode: 'insensitive' };
        }
        if (filters.active !== undefined) {
          where.active = filters.active;
        }
        if (filters.createdBy) {
          where.createdBy = filters.createdBy;
        }
        if (filters.updatedBy) {
          where.updatedBy = filters.updatedBy;
        }
        if (filters.deleted !== undefined) {
          where.deleted = filters.deleted;
        }
    
        const [items, total] = await this.prisma.$transaction([
          this.prisma.generalCountry.findMany({
            where,
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          this.prisma.generalCountry.count({ where }),
        ]);
    
        return { items, total };
      }
      async updateCountry(id: string, dto: UpdateGeneralCountryDto) {
        try {
          const existing = await this.prisma.generalCountry.findUnique({
            where: { id },
          });
    
          if (!existing) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Country with ID ${id} not found`,
            });
          }
    
          // Check for duplicate code
          if (dto.code && dto.code !== existing.code) {
            const duplicate = await this.prisma.generalCountry.findFirst({
              where: {
                code: dto.code,
                deleted: false,
                NOT: { id },
              },
            });
            if (duplicate) {
              throw new RpcException({
                code: status.ALREADY_EXISTS,
                message: `Country with code "${dto.code}" already exists`,
              });
            }
          }
    
          // Check for duplicate name
          if (dto.name && dto.name !== existing.name) {
            const duplicate = await this.prisma.generalCountry.findFirst({
              where: {
                name: dto.name,
                deleted: false,
                NOT: { id },
              },
            });
            if (duplicate) {
              throw new RpcException({
                code: status.ALREADY_EXISTS,
                message: `Country with name "${dto.name}" already exists`,
              });
            }
          }
    
          return await this.prisma.generalCountry.update({
            where: { id },
            data: {
              name: dto.name ?? existing.name,
              code: dto.code ?? existing.code,
              displayName: dto.displayName ?? existing.displayName,
              active: dto.active ?? existing.active,
            },
          });
        } catch (err: any) {
          // fallback for unknown errors
          if (err instanceof RpcException) throw err;
    
          throw new RpcException({
            code: status.INTERNAL,
            message: err.message || 'Internal server error',
          });
        }
      }
    
    
      async deleteCountry(id: string) {
    
        const existing = await this.prisma.generalCountry.findUnique({
          where: { id },
        });
    
        if (!existing) throw new NotFoundException(`Country Value with ID ${id} not found`);
    
        await this.prisma.generalCountry.delete({
          where: { id },
        });
    
        return { message: `Country Key Value with ID ${id} deleted successfully` };
      }
    
    
      async countrySearch(dto: SearchGeneralCountryDto) {
        const { page = 1, limit = 10, search } = dto;
        const skip = (page - 1) * limit;
    
        const where: any = { deleted: false };
    
        if (search && search.trim() !== '') {
          const term = search.trim();
    
          where.OR = [
            { name: { contains: term, mode: 'insensitive' } },
            { code: { contains: term, mode: 'insensitive' } },
            { displayName: { contains: term, mode: 'insensitive' } },
          ];
        }
    
        const [items, total] = await this.prisma.$transaction([
          this.prisma.generalCountry.findMany({
            skip,
            take: limit,
            where,
            orderBy: { createdAt: 'desc' },
          }),
          this.prisma.generalCountry.count({ where }),
        ]);
    
        return { items, total, page, limit };
      }
    
}


