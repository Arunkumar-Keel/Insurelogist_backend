import { forwardRef, Module } from '@nestjs/common';
import { CoverageService } from './coverage.service';
import { CoverageController } from './coverage.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [
      forwardRef (() => MasterManagementModule), 
    ],
  controllers: [CoverageController],
  providers: [CoverageService],
})
export class CoverageModule {}
