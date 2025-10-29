import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';
import { RpcException } from '@nestjs/microservices';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerVehicleBodyTypeService {
  constructor(private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {}

  async createVehicleBodyType(dto: CreateInsurerVehBodyTypeDto) {

     const isInsurerExits =  await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }        
      );
console.log('isInsurerExitsisInsurerExits', isInsurerExits);

     const isMotorBodyTypeExists = await this.grpcValidator.verify(
        'masters',
        'GetBodyType',
      { id: dto.mBodyTypeId },
       'base motor body style',
        { returnData: true }        
      )
      console.log('isMotorBodyTypeExistsisMotorBodyTypeExists', isMotorBodyTypeExists);
      
      
    const bodyType = await this.prisma.insurerBodyType.create({
      data: {
        gInsurerId: dto.gInsurerId,
        mBodyTypeId: dto.mBodyTypeId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy,
      },
    });
      return {
    ...bodyType,
    generalInsurerName: isInsurerExits.companyName || "UNDEFINED",
    motorBodyTypeName : isMotorBodyTypeExists.name || "UNDEFINED"
  };
  }

async getVehicleBodyType(id: string) {
  const bodyType = await this.prisma.insurerBodyType.findUnique({
    where: { id },
  });

  if (!bodyType) {
    throw new NotFoundException(`Vehicle body type with ID ${id} not found`);
  }

  let insurer: any = null;
  let motorBodyType: any = null;

  try {
    insurer = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: bodyType.gInsurerId },
      'insurer master',
      { returnData: true },
    );
  } catch (err) {
    insurer = { companyName: 'UNDEFINED' };
  }

  try {
    motorBodyType = await this.grpcValidator.verify(
      'masters',
      'GetBodyType',
      { id: bodyType.mBodyTypeId },
      'base motor body style',
      { returnData: true },
    );
  } catch (err) {
    motorBodyType = { name: 'UNDEFINED' };
  }

  return {
    ...bodyType,
    generalInsurerName: insurer?.companyName || 'UNDEFINED',
    motorBodyTypeName: motorBodyType?.name || 'UNDEFINED',
  };
}


 async updateVehicleBodyType(dto: { id: string } & UpdateInsurerVehBodyTypeDto) {  
  const existing = await this.prisma.insurerBodyType.findUnique({
    where: { id: dto.id },
  });

  if (!existing) {
    throw new NotFoundException(`Vehicle body type with ID ${dto.id} not found`);
  }

  const updated = await this.prisma.insurerBodyType.update({
    where: { id: dto.id },
    data: {
      gInsurerId: dto.gInsurerId,
      mBodyTypeId: dto.mBodyTypeId,
      code: dto.code,
      name: dto.name,
      isActive: dto.isActive,
      updatedBy: dto.updatedBy,
    },
  });

  let insurer: any = null;
  let motorBodyType: any = null;

  try {
    insurer = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: updated.gInsurerId },
      'insurer master',
      { returnData: true },
    );
  } catch (err) {
    insurer = { companyName: 'UNDEFINED' };
  }

  try {
    motorBodyType = await this.grpcValidator.verify(
      'masters',
      'GetBodyType',
      { id: updated.mBodyTypeId },
      'base motor body style',
      { returnData: true },
    );
  } catch (err) {
    motorBodyType = { name: 'UNDEFINED' };
  }

  return {
    ...updated,
    generalInsurerName: insurer?.companyName || 'UNDEFINED',
    motorBodyTypeName: motorBodyType?.name || 'UNDEFINED',
  };
}

 async listVehicleBodyType(filters: {
  page: number;
  limit: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  dropdown?: boolean;
}) {
  const {
    page,
    limit,
    searchTerm,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    isActive,
    dropdown = false,
  } = filters;

  const skip = (page - 1) * limit;
  const allowedSortFields = ['name', 'code', 'createdAt', 'updatedAt'];
  const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

  const where: any = { isDeleted: false };
  if (isActive !== undefined) where.isActive = isActive;
  if (searchTerm) {
    where.OR = [
      { name: { contains: searchTerm, mode: 'insensitive' } },
      { code: { contains: searchTerm, mode: 'insensitive' } },
    ];
  }

  const selectFields = dropdown
    ? {
        id: true,
        gInsurerId: true,
        mBodyTypeId: true,
        code: true,
        name: true,
      }
    : {
        id: true,
        gInsurerId: true,
        mBodyTypeId: true,
        code: true,
        name: true,
        isActive: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
      };

  const [items, totalItems] = await Promise.all([
    this.prisma.insurerBodyType.findMany({
      skip,
      take: limit,
      where,
      orderBy: { [orderField]: orderDirection },
      select: selectFields,
    }),
    this.prisma.insurerBodyType.count({ where }),
  ]);

  const enhancedItems = await Promise.all(
    items.map(async (item) => {
      let insurer: any = null;
      let motorBodyType: any = null;

      try {
        insurer = await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: item.gInsurerId },
          'insurer master',
          { returnData: true },
        );
      } catch (err) {
        insurer = { companyName: 'UNDEFINED' };
      }

      try {
        motorBodyType = await this.grpcValidator.verify(
          'masters',
          'GetBodyType',
          { id: item.mBodyTypeId },
          'base motor body style',
          { returnData: true },
        );
      } catch (err) {
        motorBodyType = { name: 'UNDEFINED' };
      }

      return {
        ...item,
        generalInsurerName: insurer?.companyName || 'UNDEFINED',
        motorBodyTypeName: motorBodyType?.name || 'UNDEFINED',
      };
    }),
  );

  return { items: enhancedItems, totalItems };
}


  async deleteVehicleBodyType(ids: string[]) {
  const existing = await this.prisma.insurerBodyType.findMany({
     where: { 
      id: { in: ids },
      isDeleted: false, 
    },
    select: { id: true },
  });

  if (existing.length !== ids.length) {
    const foundIds = existing.map(item => item.id);
    const notFoundIds = ids.filter(id => !foundIds.includes(id));
    throw new RpcException(
      `Vehicle body type(s) with ID(s) ${notFoundIds.join(', ')} not found`
    );
  }

  await this.prisma.insurerBodyType.updateMany({
    where: { id: { in: ids } },
    data: { isDeleted: true },
  });

  return {};
}
}