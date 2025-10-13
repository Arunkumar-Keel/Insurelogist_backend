import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/insurer-addon.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';

@Injectable()
export class InsurerAddonsService {
  constructor(
    private readonly prisma: PrismaService
  ) { }
  async CreateInsurerAddon(dto: CreateAddonsDto) {
    try {
      const { iplInsurerId, iplAddonId, name, insAddonId, active = true } = dto;

      const existing = await this.prisma.insurerAddon.findFirst({
        where: {
          deleted: false,
          OR: [{ name }, { iplAddonId }, { insAddonId }],
        },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Addon with the same name or ID already exists.`,
        });
      }

      const addon = await this.prisma.insurerAddon.create({
        data: {
          iplInsurerId,
          iplAddonId,
          name,
          insAddonId,
          active,
        },
      });

      return addon;
    } catch (error) {
      console.error('Error creating insurer addon:', error);
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer addon.',
      });
    }
  }

  /**
   * Get Insurer Addon by ID
   */
  async getInsurerAddons(id: string) {
    const addon = await this.prisma.insurerAddon.findUnique({
      where: { id },

    });

    if (!addon) throw new NotFoundException(`Addon with ID ${id} not found`);


    return {
      id: addon.id,
      iplAddonId: addon.iplAddonId,
      name: addon.name,

    };
  }

 
  /**
   * Update Insurer Addon
   */
  async updateInsurerAddons(id: string, dto: UpdateAddonsDto) {
    try {
      const existing = await this.prisma.insurerAddon.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException(`Addon with ID ${id} not found`);

      const updated = await this.prisma.insurerAddon.update({
        where: { id },
        data: {
          ...dto,
          updatedAt: new Date(),
        },
      });

      return updated;
    } catch (error) {
      console.error('Error updating insurer addon:', error);
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to update insurer addon.',
      });
    }
  }
}









