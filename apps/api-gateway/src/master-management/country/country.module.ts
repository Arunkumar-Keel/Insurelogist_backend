import { forwardRef, Module } from '@nestjs/common';
import { CountryService } from './country.service';
import { CountryController } from './country.controller';
import { MasterManagementModule } from '../master-management.module';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
imports: [
    forwardRef (() => MasterManagementModule), 
    FileUploadModule
  ],
    controllers: [CountryController],
  providers: [CountryService],
})
export class CountryModule {}
