import { forwardRef, Module } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import { KeyValueStoreController } from './key-value-store.controller';
import { InsurelogistModule } from '../../insurelogist.module';

@Module({
  imports: [
        forwardRef(() => InsurelogistModule), 
      ], 
  controllers: [KeyValueStoreController],
  providers: [KeyValueStoreService],
})
export class KeyValueStoreModule {}
