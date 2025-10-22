import { Controller} from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { GrpcMethod } from '@nestjs/microservices';
import { UpdateInsurerDiscountDto ,CreateInsurerDiscountDto, ListDiscountDto, DeleteDiscountDto} from './dto/insurer-discount.dto';

@Controller('insurer-discount')
export class InsurerDiscountController {
  constructor(private readonly insurerDiscountService: InsurerDiscountService) {}
 @GrpcMethod('MotorInsuranceService', 'CreateInsurerDiscount')
  async createInsurerDiscount(data: CreateInsurerDiscountDto) {
    return this.insurerDiscountService.createInsurerDiscount(data);
  }


  @GrpcMethod('MotorInsuranceService', 'GetInsurerDiscount')
  async getInsurerDiscount({ id }: { id: string }) {
    const discount = await this.insurerDiscountService.getInsurerDiscount(id);
    return { discount };
  }

 @GrpcMethod('MotorInsuranceService', 'ListInsurerDiscounts')
  async listInsurerDiscount(data: ListDiscountDto): Promise<{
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
      policyTypeId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = data;

    const filters = {
      active,
      productId,
      policyTypeId,
    };

    const result = await this.insurerDiscountService.listInsurerDiscounts(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    );

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
    };
  }


  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerDiscount')
  async updateInsurerDiscount(data: { id: string } & UpdateInsurerDiscountDto) {
    const { id, ...dto } = data;
    return this.insurerDiscountService.updateInsurerDiscount(id, dto);
  }
 @GrpcMethod('MotorInsuranceService', 'DeleteInsurerDiscount')
  async deleteInsurerDiscount(data: DeleteDiscountDto) {
    await this.insurerDiscountService.deleteInsurerDiscount(data.ids);
    return {};
  }
 
}
