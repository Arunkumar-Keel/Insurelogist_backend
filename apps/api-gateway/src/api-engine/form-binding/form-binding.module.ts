import { Module } from '@nestjs/common';
import { FormBindingController } from './form-binding.controller';
import { FormBindingService } from './form-binding.service';
import { GrpcModule } from '@app/shared';


@Module({
  imports: [GrpcModule],
  controllers: [FormBindingController],
  providers: [FormBindingService],
})
export class formBindingModule {}
