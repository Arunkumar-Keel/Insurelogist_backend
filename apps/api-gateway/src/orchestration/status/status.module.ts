import { forwardRef, Module } from '@nestjs/common';
import { StatusService } from './status.service';
import { StatusController } from './status.controller';
import { OrchestrationModule } from '../orchestration.module';

@Module({
    imports: [
              forwardRef(() => OrchestrationModule), 
            ],
  controllers: [StatusController],
  providers: [StatusService],
})
export class StatusModule {}
