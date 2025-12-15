import { forwardRef, Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { InsurelogistModule } from '../../insurelogist.module';

@Module({
  imports: [
          forwardRef(() => InsurelogistModule), 
        ],
  controllers: [LeadController],
  providers: [LeadService],
})
export class LeadModule {}
