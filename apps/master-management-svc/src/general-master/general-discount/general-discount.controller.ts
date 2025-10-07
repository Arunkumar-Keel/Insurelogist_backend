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

  @GrpcMethod('MasterManagementService', 'ListGeneralDiscountAll')
  async listGeneralDiscountAll(_: {}) {
    return this.generalDiscountService.listGeneralDiscountAll();
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralDiscount')
  async getGeneralDiscount({ id }: { id: string }) {
    const discount = await this.generalDiscountService.getGeneralDiscount(id);
    return { discount };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralDiscount')
  async listGeneralDiscount({
    page,
    limit,
    active,
    mandatory,
    autoApply,
    name,
    description,
  }: {
    page: number;
    limit: number;
    active?: boolean;
    mandatory?: boolean;
    autoApply?: boolean;
    name?: string;
    description?: string;
  }) {
    return this.generalDiscountService.listGeneralDiscount(page || 1, limit || 10, {
      active,
      mandatory,
      autoApply,
      name,
      description,
    });
  }



  @GrpcMethod('MasterManagementService', 'UpdateGeneralDiscount')
  async updateGeneralDiscount(data: { id: string } & UpdateGeneralDiscountDto) {
    const { id, ...dto } = data;
    return this.generalDiscountService.updateGeneralDiscount(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralDiscount')
  deleteGeneralDiscount(data: { id: string }) {
    this.generalDiscountService.deleteGeneralDiscount(data.id); return {};
  }


}
