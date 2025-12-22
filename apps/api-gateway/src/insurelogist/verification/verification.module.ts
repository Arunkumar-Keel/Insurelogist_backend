import { forwardRef, Module } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { VerificationController } from './verification.controller';
import { InsurelogistModule } from '../insurelogist.module';

@Module({
  imports: [
        forwardRef(() => InsurelogistModule), 
      ],
  controllers: [VerificationController],
  providers: [VerificationService],
})
export class VerificationModule {}
