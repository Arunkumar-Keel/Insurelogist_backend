import { forwardRef, Module } from '@nestjs/common';
import { TransformService } from './transform.service';
import { TransformController } from './transform.controller';
import { OrchestrationModule } from '../orchestration.module';

@Module({
 imports: [
       forwardRef(() => OrchestrationModule),
     ],
  controllers: [TransformController],
  providers: [TransformService],
  exports: [TransformService]
})
export class TransformModule {}
