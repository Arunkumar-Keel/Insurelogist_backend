import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerDiscountDto, DeleteDiscountDto, UpdateInsurerDiscountDto } from './dto/insurer-discount.dto';
import { InsurerDiscountValue } from './interface/insurer-dicount.interface';

interface IMotorInsuranceServiceGrpc {
 CreateInsurerDiscount(data: CreateInsurerDiscountDto,meta?: Record<string, any>): Observable<InsurerDiscountValue>;
    GetInsurerDiscount(data: { id: string,meta?: Record<string, any> }): Observable<InsurerDiscountValue>;
    listInsurerDiscounts(data: { page: number; limit: number }): Observable<{
        items: InsurerDiscountValue[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
    }>;
    updateInsurerDiscount(data: { id: string,meta?: Record<string, any> } & UpdateInsurerDiscountDto): Observable<InsurerDiscountValue>;
    deleteInsurerDiscount(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
}

@Injectable()
export class InsurerDiscountService {
  private grpcService: IMotorInsuranceServiceGrpc;
     
       constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
     
       onModuleInit() {
         this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
       }

        async CreateInsurerDiscount(dto: CreateInsurerDiscountDto,meta?: Record<string, any>) {
                 const payload = { ...dto, meta };  
          return await firstValueFrom(this.grpcService.CreateInsurerDiscount(payload));
          }
          
          async GetInsurerDiscount(id: string,meta?: Record<string, any>) {
            return await firstValueFrom(this.grpcService.GetInsurerDiscount({ id,meta }));
          }
        
         async listInsurerDiscount(pagination: {
         page: number;
         limit: number;
         filters?: Record<string, any>;
         sortBy?: string;
         sortOrder?: "asc" | "desc";
         searchTerm?: string;
         dropdown?: boolean;
       }) {
         const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;
       
         const grpcPayload: any = {
           page,
           limit,
           ...filters,
         };
       
         if (sortBy) grpcPayload.sortBy = sortBy;
         if (sortOrder) grpcPayload.sortOrder = sortOrder;
         if (searchTerm) grpcPayload.searchTerm = searchTerm;
         if (dropdown !== undefined) grpcPayload.dropdown = dropdown;
       
         const res: any = await firstValueFrom(this.grpcService.listInsurerDiscounts(grpcPayload));
       
         const total = res.total ?? res.totalItems ?? 0;
       
         return {
           items: res.items ?? [],
           total,
           currentPage: res.currentPage ?? page,
           totalPages: res.totalPages ?? Math.ceil(total / limit),
           limit,
         };
       }
       
          async updateInsurerDiscount(dto: UpdateInsurerDiscountDto & { id: string },meta?: any) {
            return await firstValueFrom(this.grpcService.updateInsurerDiscount({ ...dto, meta }));
          }
        
          async deleteInsurerDiscount(dto: DeleteDiscountDto,meta?: Record<string, any>) {
            return await firstValueFrom(
              this.grpcService.deleteInsurerDiscount({ids: dto.ids ,meta})
            );
          }
          
}
