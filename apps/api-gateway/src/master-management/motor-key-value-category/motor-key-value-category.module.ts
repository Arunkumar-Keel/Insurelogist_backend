import { forwardRef, Module } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { MotorKeyValueCategoryController } from './motor-key-value-category.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [
          forwardRef(() => MasterManagementModule), 
        ],
  controllers: [MotorKeyValueCategoryController],
  providers: [MotorKeyValueCategoryService],
})
export class MotorKeyValueCategoryModule {}
