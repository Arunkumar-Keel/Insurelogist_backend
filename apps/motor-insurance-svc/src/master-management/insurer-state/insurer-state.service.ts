import { Inject, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { PrismaService } from '../../prisma/prisma.service';
import type { ClientGrpc } from '@nestjs/microservices';
interface MasterService {
  GetInsurer(data: { iplInsurerId: string }): any; // or Observable<any>
}

@Injectable()
@Injectable()
export class InsurerStateService implements OnModuleInit {
  private masterService: MasterService;

  constructor(
    private readonly prisma: PrismaService,
    @Inject('MASTER_MANAGEMENT_PACKAGE') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.masterService = this.client.getService<MasterService>('MasterManagementService');
  }
   
  // Create new state
  async createState(dto: CreateInsurerStateDto) {
  // Validate insurer exists
  await this.verifyInsurer(dto.iplInsurerId);
  const existingState = await this.prisma.insurerState.findFirst({
    where: {
      deleted: false,
      OR: [{ name: dto.name }, { code: dto.code }],
    },
  });

  if (existingState) {
    const field = existingState.name === dto.name ? 'name' : 'code';
    throw new RpcException({
      code: status.ALREADY_EXISTS,
      message: `State with ${field} "${dto[field]}" already exists`,
    });
  }

  return await this.prisma.insurerState.create({
    data: {
      iplInsurerId: dto.iplInsurerId,
      iplStateId: dto.iplStateId,
      insurerCountryId: dto.insurerCountryId,
      countryId: dto.countryId,
      insurerStateId: dto.insurerStateId,
      name: dto.name,
      code: dto.code,
      active: dto.active ?? true,
    },
    include: { country: true },
  });
}

 private async verifyInsurer(iplInsurerId: string) {
  try {
    const insurer = await this.masterService.GetInsurer({ iplInsurerId }).toPromise();
    if (!insurer) throw new Error('Insurer not found');
    return insurer;
  } catch (err) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Insurer with ID ${iplInsurerId} does not exist in Master`,
    });
  }
}


 async getState(id: string) {
   const state = await this.prisma.insurerState.findUnique({
     where: { id },
     include: {
       country: true, // Include country relation
     },
   });
   if (!state) throw new NotFoundException(`State with ID ${id} not found`);
   return state;
 }

 // List states with pagination
 async listStates(page = 1, limit = 10, insurerCountryId?: string) {
   const skip = (page - 1) * limit;

   const whereClause: any = { deleted: false };
   
   // Filter by insurer country if provided
   if (insurerCountryId) {
     whereClause.insurerCountryId = insurerCountryId;
   }

   const [items, totalItems] = await Promise.all([
     this.prisma.insurerState.findMany({
       skip,
       take: limit,
       where: whereClause,
       include: {
         country: true, // Include country relation
       },
       orderBy: {
         name: 'asc', // Order by state name
       },
     }),
     this.prisma.insurerState.count({ where: whereClause }),
   ]);

   return { items, totalItems };
 }

 // Update state
 async updateState(id: string, dto: UpdateInsurerStateDto) {
   const existing = await this.prisma.insurerState.findUnique({ 
     where: { id, deleted: false } 
   });
   if (!existing) {
     throw new RpcException({
       code: status.NOT_FOUND,
       message: `State with ID ${id} not found`,
     });
   }

   // Check for duplicates within the same insurer country
   if (dto.name || dto.code) {
     const duplicate = await this.prisma.insurerState.findFirst({
       where: {
         insurerCountryId: dto.insurerCountryId || existing.insurerCountryId,
         deleted: false,
         NOT: { id },
         OR: [
           ...(dto.name ? [{ name: dto.name }] : []),
           ...(dto.code ? [{ code: dto.code }] : []),
         ],
       },
     });

     if (duplicate) {
       const field = dto.name && duplicate.name === dto.name ? 'name' : 'code';
       throw new RpcException({
         code: status.ALREADY_EXISTS,
         message: `State with ${field} "${dto[field]}" already exists in this country`,
       });
     }
   }

   return this.prisma.insurerState.update({
     where: { id },
     data: {
       ...(dto.iplStateId && { iplStateId: dto.iplStateId }),
       ...(dto.insurerCountryId && { insurerCountryId: dto.insurerCountryId }),
       ...(dto.countryId && { countryId: dto.countryId }),
       ...(dto.insurerStateId && { insurerStateId: dto.insurerStateId }),
       ...(dto.name && { name: dto.name }),
       ...(dto.code && { code: dto.code }),
       ...(dto.active !== undefined && { active: dto.active }),
       ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
     },
     include: {
       country: true,
     },
   });
 }

 // Soft delete state
 async deleteState(id: string) {
   const existing = await this.prisma.insurerState.findUnique({ 
     where: { id, deleted: false } 
   });
   if (!existing) {
     throw new NotFoundException(`State with ID ${id} not found`);
   }

   await this.prisma.insurerState.update({
     where: { id },
     data: { deleted: true },
   });

   return { message: `State with ID ${id} deleted successfully` };
 }

 // Get states by country
 async getStatesByCountry(insurerCountryId: string, page = 1, limit = 10) {
   return this.listStates(page, limit, insurerCountryId);
 }
}