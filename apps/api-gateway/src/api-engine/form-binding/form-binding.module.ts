import { Module } from '@nestjs/common';
import { FormBindingController } from './form-binding.controller';
import { FormBindingService } from './form-binding.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';


@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [FormBindingController],
  providers: [FormBindingService],
})
export class formBindingModule {}
