import { forwardRef, Module } from '@nestjs/common';
import { RtoService } from './rto.service';
import { RtoController } from './rto.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
    imports: [
        forwardRef(() => MasterManagementModule),
      ],
  controllers: [RtoController],
  providers: [RtoService],
})
export class RtoModule {}
