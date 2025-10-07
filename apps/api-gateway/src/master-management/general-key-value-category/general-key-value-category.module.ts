import { forwardRef, Module } from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GeneralKeyValueCategoryController } from './general-key-value-category.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
    imports: [
      forwardRef(() => MasterManagementModule), 
    ],
  controllers: [GeneralKeyValueCategoryController],
  providers: [GeneralKeyValueCategoryService],
})
export class GeneralKeyValueCategoryModule {}
