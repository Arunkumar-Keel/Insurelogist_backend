import { forwardRef, Module } from '@nestjs/common';
import { LeadService } from './lead.service';
import { LeadController } from './lead.controller';
import { InsurelogistModule } from '../../insurelogist.module';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
          forwardRef(() => InsurelogistModule), 
          HttpModule
        ],
  controllers: [LeadController],
  providers: [LeadService],
})
export class LeadModule {}
