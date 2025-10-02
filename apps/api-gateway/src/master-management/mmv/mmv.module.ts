import { forwardRef, Module } from '@nestjs/common';
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [forwardRef(() => MasterManagementModule)],
  controllers: [MmvController],
  providers: [MmvService],
})
export class MmvModule {}
