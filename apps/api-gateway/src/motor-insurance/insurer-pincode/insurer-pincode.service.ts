import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerPincodeDto, DeletePincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';
import { InsurerPincodeValue } from './interface/insurer-pincode.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';


interface IMotorInsuranceServiceGrpc {

  createInsurerPincode(data: CreateInsurerPincodeDto,meta?: Record<string, any>): Observable<InsurerPincodeValue>;
  ListInsurerPincodes(ata: { page: number; limit: number }): Observable<{
    items: InsurerPincodeValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  GetInsurerPincode(data: { id: string ,meta?: Record<string, any>}): Observable<InsurerPincodeValue>;
  UpdateInsurerPincode(data: { id: string ,meta?: Record<string, any>} & UpdateInsurerPincodeDto): Observable<InsurerPincodeValue>;
  DeleteInsurerPincode(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: InsurerPincodeValue[] }>;
}
@Injectable()
export class InsurerPincodeService {
  private grpcService: IMotorInsuranceServiceGrpc;


  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }
  async createInsurerPincode(dto: CreateInsurerPincodeDto,meta?: Record<string, any>) {
        const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createInsurerPincode(payload));
  }
  async getPincode(id: string,meta?: Record<string, any>) {
    console.log('travelling towards svc');
    console.log('idd:', id);
    
    const result = await firstValueFrom(this.grpcService.GetInsurerPincode({ id ,meta}));
    console.log('resultresult', result);
    return result
  }
  async listPincode(pagination: {
    page: number; limit: number;
    searchTerm?: string;
    isActive?: boolean;
    gInsurerId?: string;
    iCityId?: string;
    pinCode?: string;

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
    const res: any = await firstValueFrom(this.grpcService.ListInsurerPincodes(payload));

    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
      limit,
    };
  }

  async updatePincode(dto: UpdateInsurerPincodeDto& { id: string },meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.UpdateInsurerPincode({ ...dto,meta }));
  }

  async deletePincode(dto: DeletePincodeDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.DeleteInsurerPincode({ ids: dto.ids,meta })
    );
  }


}
