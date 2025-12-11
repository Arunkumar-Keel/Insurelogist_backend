import { forwardRef, Module } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { KeyValueCategoryController } from './key-value-category.controller';
import { InsurelogistModule } from '../../insurelogist.module';

@Module({
 imports: [
      forwardRef(() => InsurelogistModule), 
    ],  controllers: [KeyValueCategoryController],
  providers: [KeyValueCategoryService],
})
export class KeyValueCategoryModule {}
