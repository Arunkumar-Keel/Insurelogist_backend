import { forwardRef, Module } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { GeneralDiscountController } from './general-discount.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [
        forwardRef(() => MasterManagementModule),
      ],
  controllers: [GeneralDiscountController],
  providers: [GeneralDiscountService],
})
export class GeneralDiscountModule {}
