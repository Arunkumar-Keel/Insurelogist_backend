import { Controller } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('general-discount')
export class GeneralDiscountController {
  constructor(private readonly generalDiscountService: GeneralDiscountService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralDiscount')
  async createGeneralDiscount(data: CreateGeneralDiscountDto) {
    return this.generalDiscountService.createGeneralDiscount(data);
  }


  @GrpcMethod('MasterManagementService', 'GetGeneralDiscount')
  async getGeneralDiscount({ id }: { id: string }) {
    const discount = await this.generalDiscountService.getGeneralDiscount(id);
    return { discount };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralDiscount')
async listGeneralDiscount(data: {
  page?: number;
  limit?: number;
  active?: boolean;
  productId?: string;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
  policyTypeId?: string;
 searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  dropdown?: boolean;
}): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const { 
    page = 1, 
    limit = 10,
    active,
    productId,
    createdBy,
    updatedBy,
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false  } = data;

     const filters = {
    active,
    productId,
    createdBy,
    updatedBy,
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
  };

  const result = await this.generalDiscountService.listGeneralDiscounts(
    page, 
    limit, 
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown
  );
  return {
    items: result.items || [],
    total: result.total || 0,
    currentPage: result.currentPage || page,
    totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
  };
}



  @GrpcMethod('MasterManagementService', 'UpdateGeneralDiscount')
  async updateGeneralDiscount(data: { id: string } & UpdateGeneralDiscountDto) {
    const { id, ...dto } = data;
    return this.generalDiscountService.updateGeneralDiscount(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralDiscount')
 async deleteGeneralDiscount(data: {  ids: string[] }) {
   await  this.generalDiscountService.deleteGeneralDiscount(data.ids); return {};
  }


}
