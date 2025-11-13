import { Controller} from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { GrpcMethod } from '@nestjs/microservices';
import { UpdateInsurerDiscountDto ,CreateInsurerDiscountDto, ListDiscountDto, DeleteDiscountDto} from './dto/insurer-discount.dto';

@Controller('insurer-discount')
export class InsurerDiscountController {
  constructor(private readonly insurerDiscountService: InsurerDiscountService) {}
 @GrpcMethod('MotorInsuranceService', 'CreateInsurerDiscount')
  async createInsurerDiscount(data: CreateInsurerDiscountDto& { meta?: any }) {
    return this.insurerDiscountService.createInsurerDiscount(data);
  }


  @GrpcMethod('MotorInsuranceService', 'GetInsurerDiscount')
  async getInsurerDiscount(payload: { id: string;meta?: any }) {
    const { id, meta } = payload;
    const discount = await this.insurerDiscountService.getInsurerDiscount(id,meta);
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
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = data;

 const result = await this.insurerDiscountService.listInsurerDiscounts(
      page,
      limit,
      { isActive },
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
  async updateInsurerDiscount(data: { id: string,meta?: any } & UpdateInsurerDiscountDto) {
    const { id,meta, ...dto } = data;
    const update = await this.insurerDiscountService.updateInsurerDiscount(id, dto);
    return {discount : update}
  }
 @GrpcMethod('MotorInsuranceService', 'DeleteInsurerDiscount')
  async deleteInsurerDiscount(data: DeleteDiscountDto,meta?: any) {
    await this.insurerDiscountService.deleteInsurerDiscount(data.ids,meta);
    return {};
  }
 
}
