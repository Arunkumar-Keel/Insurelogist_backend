import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerPincodeDto, DeletePincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';
import { InsurerPincodeValue } from './interface/insurer-pincode.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';


interface IMotorInsuranceServiceGrpc {

 createInsurerPincode(data: CreateInsurerPincodeDto): Observable<InsurerPincodeValue>;
  listInsurerPincode(ata: { page: number; limit: number }): Observable<{
      items: InsurerPincodeValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  getInsurerPincode(data: { id: string }): Observable<InsurerPincodeValue>;
  updateInsurerPincode(data: { id: string } & UpdateInsurerPincodeDto): Observable<InsurerPincodeValue>;
  deleteInsurerPincode(data: { ids: string[] }): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: InsurerPincodeValue[] }>;
}
@Injectable()
export class InsurerPincodeService {
  private grpcService: IMotorInsuranceServiceGrpc;
        
        
              constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
          onModuleInit() {
            this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
          }
  async createInsurerPincode(dto: CreateInsurerPincodeDto) {
      return await firstValueFrom(this.grpcService.createInsurerPincode(dto));
    }
  
   
  
    async getPincode(id: string) {
      return await firstValueFrom(this.grpcService.getInsurerPincode({ id }));
    }
    async listPincode(pagination: {
     page: number; limit: number;
      searchTerm?: string;
    active?: boolean;
        countryId?: string;
            stateId?: string;
                districtId?: string;
                
},
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const { page, limit, ...filters } = pagination;

     const payload = {

      page,
      limit,
      ...filters,
       sortBy,
    sortOrder,
    dropdown,
     };
  const res: any = await firstValueFrom(this.grpcService.listInsurerPincode(payload));

  const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
  return {
    items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
  };
}
  
    async updatePincode(dto: UpdateInsurerPincodeDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerPincode(dto));
    }
  
    async deletePincode(dto: DeletePincodeDto) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerPincode({ids: dto.ids })
      );
    }
 
   
}
