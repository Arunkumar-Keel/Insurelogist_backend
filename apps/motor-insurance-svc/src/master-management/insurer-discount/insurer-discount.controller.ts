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
 @GrpcMethod('MotorInsuranceService', 'GetInsurerDiscounts')
  async getInsurerDiscounts(payload: { gDiscountId: string; gInsurerId: string }) {
    const {gDiscountId, gInsurerId } = payload;
    const discount = await this.insurerDiscountService.getInsurerDiscounts(gDiscountId, gInsurerId);
    return { discount };
  }

 @GrpcMethod('MotorInsuranceService', 'ListInsurerDiscounts')
async listInsurerDiscount(data: ListDiscountDto) {
  const filters: Record<string, any> = {};

  if (data.isActive !== undefined) filters.isActive = data.isActive;
  if (data.gInsurerId) filters.gInsurerId = data.gInsurerId;
  if (data.gDiscountId) filters.gDiscountId = data.gDiscountId;
  if (data.gProductId) filters.gProductId = data.gProductId;
  if (data.gPolicyTypeId) filters.gPolicyTypeId = data.gPolicyTypeId;

  return this.insurerDiscountService.listInsurerDiscounts(
    data.page,
    data.limit,
    filters,
    data.sortBy,
    data.sortOrder,
    data.searchTerm,
    data.dropdown
  );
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
